// UC08 Payer des frais en ligne · UC09 Recevoir la confirmation de paiement (webhook Papi)
// Applique les protections du guide d'intégration Papi (docs/PAPI_INTEGRATION_GUIDE.md).
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  candidatures, concours, db, documents, inscriptions, paiements, parcours, universites, utilisateurs, type Tx,
} from "../../db/index.js";
import { env } from "../../config/env.js";
import { envoyerSansAttendre, gabarit } from "../../lib/brevo.js";
import { AppError, estDoublon, Introuvable, NonAutorise, RegleMetier } from "../../lib/erreurs.js";
import { creerLienPaiement, lireMethode, lireStatut, MONTANT_MINIMUM, notificationSchema, type NotificationPapi } from "../../lib/papi.js";
import { verifierDossierComplet } from "../pieces/pieces.service.js";
import { codeVerification, correspondAEmpreinte, secretAleatoire, sha256, type Session } from "../../lib/securite.js";

const REUTILISATION_LIEN_MS = 30_000; // RG16
const RAISON_LIEN_REMPLACE = "Remplacé par un nouveau lien de paiement";
type Paiement = typeof paiements.$inferSelect;
export type Cible = { candidatureId: string } | { inscriptionId: string };

// Charge l'objet à payer et calcule le montant CÔTÉ SERVEUR (RG12)
async function chargerCible(session: Session, cible: Cible) {
  if ("candidatureId" in cible) {
    const [r] = await db.select({ c: candidatures, co: concours }).from(candidatures)
      .innerJoin(concours, eq(candidatures.concoursId, concours.id))
      .where(and(eq(candidatures.id, cible.candidatureId), eq(candidatures.candidatId, session.id)));
    if (!r) throw Introuvable("Candidature introuvable");
    if (r.c.statut !== "EN_ATTENTE_PAIEMENT") throw RegleMetier("Les frais de ce concours sont déjà payés");
    return { objet: "FRAIS_CONCOURS" as const, universiteId: r.co.universiteId, montant: r.co.fraisConcours,
      candidatureId: r.c.id, inscriptionId: null, description: `Frais de concours — ${r.co.titre} (${r.c.numeroDossier})` };
  }
  const [r] = await db.select({ i: inscriptions, co: concours }).from(inscriptions)
    .innerJoin(candidatures, eq(inscriptions.candidatureId, candidatures.id))
    .innerJoin(concours, eq(candidatures.concoursId, concours.id))
    .where(and(eq(inscriptions.id, cible.inscriptionId), eq(inscriptions.etudiantId, session.id)));
  if (!r) throw Introuvable("Inscription introuvable");
  if (r.i.statut !== "EN_ATTENTE_PAIEMENT") throw RegleMetier("Les frais d'inscription sont déjà payés");
  await verifierDossierComplet(null, r.i.id); // RG26 : photo + fiche d'inscription signée avant le paiement
  return { objet: "FRAIS_INSCRIPTION" as const, universiteId: r.co.universiteId, montant: r.co.fraisInscription,
    candidatureId: null, inscriptionId: r.i.id, description: `Frais d'inscription ${r.i.anneeUniversitaire} — ${r.co.titre}` };
}

export async function demanderPaiement(session: Session, cible: Cible) {
  const c = await chargerCible(session, cible);
  if (c.montant < MONTANT_MINIMUM) throw RegleMetier(`Montant trop faible (minimum ${MONTANT_MINIMUM} Ar)`);
  const filtreCible = c.candidatureId ? eq(paiements.candidatureId, c.candidatureId) : eq(paiements.inscriptionId, c.inscriptionId!);

  // RG16 : un lien EN_ATTENTE de moins de 30 s et jamais visité est renvoyé (double clic) ; sinon il est remplacé
  const enAttente = await db.query.paiements.findFirst({ where: and(filtreCible, eq(paiements.statut, "EN_ATTENTE")) });
  if (enAttente) {
    const recent = Date.now() - enAttente.creeLe.getTime() < REUTILISATION_LIEN_MS;
    if (recent && !enAttente.visiteLe && enAttente.urlPaiement && enAttente.montant === c.montant)
      return { paiementId: enAttente.id, url: enAttente.urlPaiement, montant: c.montant };
    await db.update(paiements).set({ statut: "ECHOUE", erreur: RAISON_LIEN_REMPLACE })
      .where(and(eq(paiements.id, enAttente.id), eq(paiements.statut, "EN_ATTENTE")));
  }

  // Jeton secret placé dans l'URL de notification : on n'en garde que l'empreinte (RG19)
  const jeton = secretAleatoire(32);
  let p: Paiement;
  try {
    [p] = await db.insert(paiements).values({
      universiteId: c.universiteId, utilisateurId: session.id, objet: c.objet, candidatureId: c.candidatureId,
      inscriptionId: c.inscriptionId, montant: c.montant, jetonHash: sha256(jeton),
    }).returning();
  } catch (err) {
    // Deux demandes au même instant : l'index unique partiel n'autorise qu'UN paiement EN_ATTENTE
    if (estDoublon(err)) throw new AppError(409, "PAIEMENT_EN_COURS", "Un lien de paiement est en cours de création, réessayez");
    throw err;
  }

  const u = await db.query.utilisateurs.findFirst({ where: eq(utilisateurs.id, session.id) });
  const retour = `${env.FRONT_URL}/paiement/retour?paiement=${p.id}`;
  try {
    // APPEL RÉSEAU HORS DE TOUTE TRANSACTION : Papi peut mettre plusieurs secondes à répondre
    const lien = await creerLienPaiement({
      reference: p.id, montant: c.montant, description: c.description,
      clientNom: `${u?.prenom ?? ""} ${u?.nom ?? ""}`.trim() || "Client UniMada",
      clientEmail: u?.email, clientTelephone: u?.telephone,
      notificationUrl: `${env.PUBLIC_URL}/api/paiements/notification?paiement=${p.id}&jeton=${jeton}`,
      successUrl: retour, // n'est JAMAIS une preuve de paiement
      failureUrl: `${retour}&echec=1`,
    });
    await db.update(paiements).set({ urlPaiement: lien.url, notificationTokenHash: sha256(lien.notificationToken) })
      .where(eq(paiements.id, p.id));
    return { paiementId: p.id, url: lien.url, montant: c.montant };
  } catch (err) {
    await db.update(paiements).set({ statut: "ECHOUE", erreur: err instanceof AppError ? err.code : "ERREUR_INCONNUE" })
      .where(and(eq(paiements.id, p.id), eq(paiements.statut, "EN_ATTENTE")));
    throw err;
  }
}

// Le client revient de Papi : ce lien ne sera plus jamais réutilisé (piège 2 du guide)
export async function signalerRetour(session: Session, id: string) {
  await db.update(paiements).set({ visiteLe: new Date() })
    .where(and(eq(paiements.id, id), eq(paiements.utilisateurId, session.id), sql`${paiements.visiteLe} is null`));
}

export async function statut(session: Session, id: string) {
  const p = await db.query.paiements.findFirst({ where: and(eq(paiements.id, id), eq(paiements.utilisateurId, session.id)) });
  if (!p) throw Introuvable("Paiement introuvable");
  const recu = p.statut === "REUSSI"
    ? await db.query.documents.findFirst({ where: and(eq(documents.paiementId, p.id), eq(documents.type, "RECU")) })
    : null;
  return { id: p.id, statut: p.statut, objet: p.objet, montant: p.montant, methode: p.methode, erreur: p.erreur,
    recuId: recu?.id ?? null, candidatureId: p.candidatureId, inscriptionId: p.inscriptionId };
}

// ---------------------------------------------------------------------------
// UC09 — Réception de la notification Papi
// ---------------------------------------------------------------------------
const requeteSchema = z.object({ paiement: z.string().uuid(), jeton: z.string().min(20).max(100) });

export async function recevoirNotification(query: unknown, corps: unknown) {
  const q = requeteSchema.safeParse(query);
  if (!q.success) throw NonAutorise("Notification non authentifiée");
  const p = await db.query.paiements.findFirst({ where: eq(paiements.id, q.data.paiement) });
  // Même réponse pour « paiement inconnu » et « mauvais jeton » : on ne renseigne pas un attaquant
  if (!p || !correspondAEmpreinte(q.data.jeton, p.jetonHash)) {
    console.warn("Notification Papi refusée : jeton invalide", q.data.paiement);
    throw NonAutorise("Notification non authentifiée");
  }
  const n = notificationSchema.parse(corps ?? {});
  await traiterNotification(p, n);
}

async function traiterNotification(p: Paiement, n: NotificationPapi) {
  // Seconde vérification : le notificationToken que Papi nous a donné à la création du lien
  if (!p.notificationTokenHash || !n.notificationToken || !correspondAEmpreinte(n.notificationToken, p.notificationTokenHash)) {
    console.warn("notificationToken invalide pour", p.id);
    throw NonAutorise("Notification non authentifiée");
  }
  if (n.merchantPaymentReference && n.merchantPaymentReference !== p.id) throw NonAutorise("Référence incohérente");

  const issue = lireStatut(n.paymentStatus);
  if (issue === "en_attente" || issue === "inconnue") return; // rien à faire (journalisé par Papi)
  if (issue === "echec") {
    await db.update(paiements).set({ statut: "ECHOUE", erreur: n.message ?? "Paiement refusé", referenceExterne: n.paymentReference ?? null })
      .where(and(eq(paiements.id, p.id), eq(paiements.statut, "EN_ATTENTE")));
    return;
  }
  // --- Paiement réussi ---
  if (p.statut === "REUSSI" || p.statut === "ANOMALIE" || p.statut === "REMBOURSE") return; // déjà traité
  const conforme = n.amount === p.montant && (!n.currency || n.currency.toUpperCase() === "MGA"); // RG13
  if (!conforme) return marquerAnomalie(p, `Montant incohérent : reçu ${n.amount} ${n.currency ?? ""}, attendu ${p.montant} MGA`, n);
  if (p.statut === "ECHOUE" && p.erreur !== RAISON_LIEN_REMPLACE) return marquerAnomalie(p, "Argent reçu sur un paiement refusé", n);
  await encaisser(p, n);
}

async function marquerAnomalie(p: Paiement, erreur: string, n: NotificationPapi) {
  // RG15 : on garde la référence Papi, la méthode et le montant reçu pour pouvoir rembourser
  await db.update(paiements).set({
    statut: "ANOMALIE", erreur, montantRecu: n.amount ?? null, referenceExterne: n.paymentReference ?? null,
    methode: lireMethode(n.paymentMethod),
  }).where(and(eq(paiements.id, p.id), sql`${paiements.statut} in ('EN_ATTENTE','ECHOUE')`));
}

async function encaisser(p: Paiement, n: NotificationPapi) {
  const depuis = p.statut; // EN_ATTENTE, ou ECHOUE « remplacé » (lien ancien payé quand même)
  const resultat = await db.transaction(async (tx) => {
    // RG14 : écriture CONDITIONNELLE — 0 ligne modifiée = déjà encaissé par une autre notification
    const maj = await tx.update(paiements).set({
      statut: "REUSSI", methode: lireMethode(n.paymentMethod), referenceExterne: n.paymentReference ?? null,
      montantRecu: n.amount ?? null, erreur: null, confirmeLe: new Date(),
    }).where(and(eq(paiements.id, p.id), eq(paiements.statut, depuis))).returning({ id: paiements.id });
    if (maj.length === 0) return null;
    return appliquerPaiement(tx, p);
  }).catch(async (err) => {
    if (err instanceof AppError && err.code === "DEJA_PAYE") {
      await marquerAnomalie(p, "Objet déjà payé : paiement en trop", n);
      return null;
    }
    throw err;
  });
  if (resultat) envoyerSansAttendre(resultat.email);
}

// Met à jour l'objet payé et émet les documents, DANS la transaction de l'encaissement
async function appliquerPaiement(tx: Tx, p: Paiement) {
  const u = (await tx.query.utilisateurs.findFirst({ where: eq(utilisateurs.id, p.utilisateurId) }))!;
  const univ = (await tx.query.universites.findFirst({ where: eq(universites.id, p.universiteId) }))!;
  const numeroRecu = `R-${univ.sigle}-${new Date().getFullYear()}-${p.id.slice(0, 8).toUpperCase()}`;
  const docs: { type: "RECU" | "CERTIFICAT_SCOLARITE"; code: string }[] = [];
  let detail = "";

  if (p.candidatureId) {
    const maj = await tx.update(candidatures).set({ statut: "PAYEE" })
      .where(and(eq(candidatures.id, p.candidatureId), eq(candidatures.statut, "EN_ATTENTE_PAIEMENT"))).returning();
    if (maj.length === 0) throw new AppError(409, "DEJA_PAYE", "Candidature déjà payée");
    detail = `Frais de concours — dossier ${maj[0].numeroDossier}`;
  } else if (p.inscriptionId) {
    const i = await validerInscription(tx, p.inscriptionId);
    detail = `Frais d'inscription ${i.anneeUniversitaire} — matricule ${i.matricule}`;
    const code = codeVerification();
    await tx.insert(documents).values({ universiteId: p.universiteId, titulaireId: u.id, type: "CERTIFICAT_SCOLARITE",
      numero: `CS-${i.matricule}`, codeVerification: code, inscriptionId: i.id });
    docs.push({ type: "CERTIFICAT_SCOLARITE", code });
  }
  const code = codeVerification();
  await tx.insert(documents).values({ universiteId: p.universiteId, titulaireId: u.id, type: "RECU", numero: numeroRecu,
    codeVerification: code, paiementId: p.id });
  docs.push({ type: "RECU", code });

  return {
    email: {
      to: u.email, nom: `${u.prenom} ${u.nom}`, objet: `Paiement reçu — ${p.montant.toLocaleString("fr-FR")} Ar`,
      html: gabarit("Paiement confirmé", `<p>${detail}</p><p>Montant : <b>${p.montant.toLocaleString("fr-FR")} Ar</b><br>
        Reçu n° ${numeroRecu}</p>${docs.map((d) => `<p>${d.type === "RECU" ? "Reçu" : "Certificat de scolarité"} vérifiable :
        <a href="${env.FRONT_URL}/verifier/${d.code}">${env.FRONT_URL}/verifier/${d.code}</a></p>`).join("")}`, univ.nom),
    },
  };
}

// UC11 étape 5 : inscription VALIDEE, matricule ANNÉE-PARCOURS-0001 (RG11), rôle ETUDIANT
async function validerInscription(tx: Tx, inscriptionId: string) {
  const [i] = await tx.select({ i: inscriptions, code: parcours.code }).from(inscriptions)
    .innerJoin(parcours, eq(inscriptions.parcoursId, parcours.id)).where(eq(inscriptions.id, inscriptionId));
  if (!i || i.i.statut !== "EN_ATTENTE_PAIEMENT") throw new AppError(409, "DEJA_PAYE", "Inscription déjà payée");
  const annee = i.i.anneeUniversitaire.slice(0, 4);
  // Verrou transactionnel par université : deux validations simultanées n'obtiennent pas le même numéro
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${i.i.universiteId}))`);
  const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(inscriptions)
    .where(and(eq(inscriptions.universiteId, i.i.universiteId), sql`${inscriptions.matricule} like ${annee + "-" + i.code + "-%"}`));
  const matricule = `${annee}-${i.code}-${String(n + 1).padStart(4, "0")}`;
  const [maj] = await tx.update(inscriptions).set({ statut: "VALIDEE", matricule, valideeLe: new Date() })
    .where(eq(inscriptions.id, inscriptionId)).returning();
  await tx.update(utilisateurs).set({ role: "ETUDIANT" }).where(eq(utilisateurs.id, i.i.etudiantId));
  return maj;
}
