// UC05 Gérer les concours · UC10 Traiter les candidatures et publier les résultats
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { candidatures, concours, db, mentions, parcours, publications, universites, utilisateurs } from "../../db/index.js";
import { envoyerSansAttendre, gabarit } from "../../lib/brevo.js";
import { Introuvable, RegleMetier } from "../../lib/erreurs.js";
import { MONTANT_MINIMUM } from "../../lib/papi.js";
import { parcoursDeLUniversite } from "../administration/administration.service.js";
import { verifierDossierComplet } from "../pieces/pieces.service.js";
import { env } from "../../config/env.js";

export type DonneesConcours = {
  titre: string; description?: string; parcoursId: string; niveau: "L1" | "L3" | "M1";
  anneeUniversitaire: string; nbPlaces: number; dateOuverture: string; dateCloture: string; dateEpreuve: string;
  fraisConcours: number; fraisInscription: number;
};

function verifier(d: DonneesConcours) {
  // RG05 : ouverture < clôture < épreuve · RG06 : frais ≥ 300 Ar
  if (!(d.dateOuverture < d.dateCloture && d.dateCloture < d.dateEpreuve))
    throw RegleMetier("Les dates doivent respecter : ouverture < clôture < épreuve");
  if (d.fraisConcours < MONTANT_MINIMUM || d.fraisInscription < MONTANT_MINIMUM)
    throw RegleMetier(`Les frais doivent être d'au moins ${MONTANT_MINIMUM} Ar (minimum Papi)`);
}

export async function lister(universiteId: string) {
  return db.select({
    id: concours.id, titre: concours.titre, niveau: concours.niveau, anneeUniversitaire: concours.anneeUniversitaire,
    nbPlaces: concours.nbPlaces, dateOuverture: concours.dateOuverture, dateCloture: concours.dateCloture,
    dateEpreuve: concours.dateEpreuve, fraisConcours: concours.fraisConcours, fraisInscription: concours.fraisInscription,
    statut: concours.statut, parcoursId: concours.parcoursId, description: concours.description,
    parcours: parcours.nom, mention: mentions.nom,
    nbCandidatures: sql<number>`(select count(*)::int from candidature c where c.concours_id = "concours"."concours_id")`,
    nbPayees: sql<number>`(select count(*)::int from candidature c where c.concours_id = "concours"."concours_id" and c.candidature_statut <> 'EN_ATTENTE_PAIEMENT')`,
  }).from(concours)
    .innerJoin(parcours, eq(concours.parcoursId, parcours.id))
    .innerJoin(mentions, eq(parcours.mentionId, mentions.id))
    .where(eq(concours.universiteId, universiteId))
    .orderBy(desc(concours.creeLe));
}

export async function obtenir(universiteId: string, id: string) {
  const c = await db.query.concours.findFirst({ where: and(eq(concours.id, id), eq(concours.universiteId, universiteId)) });
  if (!c) throw Introuvable("Concours introuvable");
  return c;
}

export async function creer(universiteId: string, d: DonneesConcours) {
  verifier(d);
  await parcoursDeLUniversite(universiteId, d.parcoursId);
  const [c] = await db.insert(concours).values({ ...d, universiteId, statut: "BROUILLON" }).returning();
  return c;
}

export async function modifier(universiteId: string, id: string, d: DonneesConcours) {
  const c = await obtenir(universiteId, id);
  if (c.statut !== "BROUILLON") throw RegleMetier("Seul un concours en brouillon peut être modifié");
  verifier(d);
  await parcoursDeLUniversite(universiteId, d.parcoursId);
  const [m] = await db.update(concours).set(d).where(eq(concours.id, id)).returning();
  return m;
}

export async function changerStatut(universiteId: string, id: string, action: "publier" | "cloturer") {
  const c = await obtenir(universiteId, id);
  if (action === "publier" && c.statut !== "BROUILLON") throw RegleMetier("Le concours n'est pas en brouillon");
  if (action === "cloturer" && c.statut !== "OUVERT") throw RegleMetier("Le concours n'est pas ouvert");
  const [m] = await db.update(concours).set({ statut: action === "publier" ? "OUVERT" : "CLOS" })
    .where(eq(concours.id, id)).returning();
  return m;
}

// ---------- UC10 ----------
export async function candidaturesDuConcours(universiteId: string, concoursId: string, statut?: string) {
  await obtenir(universiteId, concoursId);
  return db.select({
    id: candidatures.id, numeroDossier: candidatures.numeroDossier, statut: candidatures.statut,
    note: candidatures.note, rang: candidatures.rang, motifRejet: candidatures.motifRejet,
    serieBac: candidatures.serieBac, anneeBac: candidatures.anneeBac, deposeLe: candidatures.deposeLe,
    nom: utilisateurs.nom, prenom: utilisateurs.prenom, email: utilisateurs.email, telephone: utilisateurs.telephone,
  }).from(candidatures).innerJoin(utilisateurs, eq(candidatures.candidatId, utilisateurs.id))
    .where(and(
      eq(candidatures.concoursId, concoursId),
      statut ? eq(candidatures.statut, statut as typeof candidatures.$inferSelect.statut) : undefined,
    ))
    .orderBy(asc(candidatures.rang), asc(utilisateurs.nom));
}

async function candidatureDuConcours(universiteId: string, id: string) {
  const [row] = await db.select({ c: candidatures, statutConcours: concours.statut })
    .from(candidatures).innerJoin(concours, eq(candidatures.concoursId, concours.id))
    .where(and(eq(candidatures.id, id), eq(concours.universiteId, universiteId)));
  if (!row) throw Introuvable("Candidature introuvable");
  return row;
}

export async function decider(universiteId: string, id: string, decision: "VALIDEE" | "REJETEE", motif?: string) {
  const { c, statutConcours } = await candidatureDuConcours(universiteId, id);
  if (statutConcours === "RESULTATS_PUBLIES") throw RegleMetier("Les résultats sont déjà publiés");
  // RG08 : seule une candidature payée est étudiée
  if (!["PAYEE", "VALIDEE", "REJETEE"].includes(c.statut)) throw RegleMetier("Cette candidature n'est pas payée");
  if (decision === "REJETEE" && !motif) throw RegleMetier("Le motif du rejet est obligatoire");
  if (decision === "VALIDEE") await verifierDossierComplet(c.id, null); // RG26
  const [m] = await db.update(candidatures)
    .set({ statut: decision, motifRejet: decision === "REJETEE" ? motif : null, note: null, rang: null })
    .where(eq(candidatures.id, id)).returning();
  return m;
}

// Saisie des notes puis classement automatique (RG09)
export async function saisirNotes(universiteId: string, concoursId: string, notes: { candidatureId: string; note: number | null }[]) {
  const c = await obtenir(universiteId, concoursId);
  if (c.statut === "RESULTATS_PUBLIES") throw RegleMetier("Les résultats sont déjà publiés");
  await db.transaction(async (tx) => {
    for (const n of notes) {
      await tx.update(candidatures).set({ note: n.note === null ? null : n.note.toFixed(2) })
        .where(and(eq(candidatures.id, n.candidatureId), eq(candidatures.concoursId, concoursId),
          sql`${candidatures.statut} in ('VALIDEE','ADMIS','LISTE_ATTENTE','NON_ADMIS')`));
    }
  });
  return classer(universiteId, concoursId);
}

export async function classer(universiteId: string, concoursId: string) {
  const c = await obtenir(universiteId, concoursId);
  const evalues = await db.select().from(candidatures).where(and(
    eq(candidatures.concoursId, concoursId),
    sql`${candidatures.statut} in ('VALIDEE','ADMIS','LISTE_ATTENTE','NON_ADMIS')`,
    sql`${candidatures.note} is not null`,
  )).orderBy(desc(candidatures.note));
  await db.transaction(async (tx) => {
    let rang = 0;
    for (const e of evalues) {
      rang++;
      const note = Number(e.note);
      // RG09 : sous 10/20 → NON_ADMIS ; sinon ADMIS dans la limite des places, puis LISTE_ATTENTE
      const statut = note < 10 ? "NON_ADMIS" : rang <= c.nbPlaces ? "ADMIS" : "LISTE_ATTENTE";
      await tx.update(candidatures).set({ rang, statut }).where(eq(candidatures.id, e.id));
    }
  });
  return candidaturesDuConcours(universiteId, concoursId);
}

export async function publierResultats(universiteId: string, auteurId: string, concoursId: string) {
  const c = await obtenir(universiteId, concoursId);
  if (c.statut === "RESULTATS_PUBLIES") throw RegleMetier("Les résultats sont déjà publiés");
  const [sansNote] = await db.select({ n: sql<number>`count(*)::int` }).from(candidatures)
    .where(and(eq(candidatures.concoursId, concoursId), eq(candidatures.statut, "VALIDEE"), sql`${candidatures.note} is null`));
  if (sansNote.n > 0) throw RegleMetier(`${sansNote.n} candidat(s) validé(s) sans note : publication impossible`);
  const liste = await candidaturesDuConcours(universiteId, concoursId);
  const admis = liste.filter((l) => l.statut === "ADMIS");
  const attente = liste.filter((l) => l.statut === "LISTE_ATTENTE");
  // RG22 : la page publique n'affiche jamais les notes
  const ligne = (l: (typeof liste)[number]) => `${l.rang}. ${l.numeroDossier} — ${l.nom.toUpperCase()} ${l.prenom}`;
  const contenu = [
    `Résultats du concours « ${c.titre} » (${c.anneeUniversitaire}).`, "",
    `ADMIS (${admis.length}) :`, ...admis.map(ligne), "",
    `LISTE D'ATTENTE (${attente.length}) :`, ...(attente.length ? attente.map(ligne) : ["—"]), "",
    "Les candidats admis peuvent finaliser leur inscription depuis leur espace UniMada.",
  ].join("\n");
  await db.transaction(async (tx) => {
    await tx.update(concours).set({ statut: "RESULTATS_PUBLIES" }).where(eq(concours.id, concoursId));
    await tx.insert(publications).values({
      universiteId, auteurId, titre: `Résultats — ${c.titre}`, contenu, type: "RESULTAT_CONCOURS",
      audience: "PUBLIC", concoursId, epinglee: true, statut: "PUBLIEE", publieeLe: new Date(),
    });
  });
  const univ = await db.query.universites.findFirst({ where: eq(universites.id, universiteId) });
  const libelle: Record<string, string> = {
    ADMIS: "Félicitations, vous êtes <b>ADMIS(E)</b>. Finalisez votre inscription depuis votre espace.",
    LISTE_ATTENTE: "Vous êtes sur <b>liste d'attente</b>. Nous vous recontacterons si une place se libère.",
    NON_ADMIS: "Nous avons le regret de vous informer que vous n'êtes <b>pas admis(e)</b>.",
    REJETEE: "Votre dossier n'a pas été retenu.",
  };
  for (const l of liste) {
    if (!libelle[l.statut]) continue;
    envoyerSansAttendre({
      to: l.email, nom: `${l.prenom} ${l.nom}`, objet: `Résultats — ${c.titre}`,
      html: gabarit(`Résultats du concours`, `<p>Dossier ${l.numeroDossier}</p><p>${libelle[l.statut]}</p>
        <p><a href="${env.FRONT_URL}/espace">Mon espace</a></p>`, univ?.nom),
    });
  }
  return { admis: admis.length, listeAttente: attente.length };
}
