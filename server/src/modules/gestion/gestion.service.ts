// UC14 Tableau de bord et encaissements · UC15 Consulter et exporter les listes
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import {
  candidatures, concours, db, inscriptions, journalExports, paiements, parcours, questionsVisiteurs, utilisateurs,
} from "../../db/index.js";
import { Introuvable, RegleMetier } from "../../lib/erreurs.js";
import { versCsv, versXlsx, type Colonne } from "../../lib/export.js";

// ---------- UC14 ----------
export async function indicateurs(universiteId: string) {
  const compte = async (table: typeof concours | typeof inscriptions | typeof questionsVisiteurs, cond: SQL | undefined) =>
    (await db.select({ n: sql<number>`count(*)::int` }).from(table).where(cond))[0].n;
  const [cand] = await db.select({
    total: sql<number>`count(*)::int`,
    payees: sql<number>`count(*) filter (where ${candidatures.statut} <> 'EN_ATTENTE_PAIEMENT')::int`,
    admis: sql<number>`count(*) filter (where ${candidatures.statut} = 'ADMIS')::int`,
  }).from(candidatures).innerJoin(concours, eq(candidatures.concoursId, concours.id)).where(eq(concours.universiteId, universiteId));
  const [enc] = await db.select({ total: sql<number>`coalesce(sum(${paiements.montant}),0)::int` }).from(paiements)
    .where(and(eq(paiements.universiteId, universiteId), eq(paiements.statut, "REUSSI")));
  const parConcours = await db.select({
    concours: concours.titre, statut: concours.statut,
    candidats: sql<number>`(select count(*)::int from candidature c where c.concours_id = "concours"."concours_id")`,
    encaisse: sql<number>`(select coalesce(sum(p.paiement_montant),0)::int from paiement p join candidature c on c.candidature_id = p.candidature_id
      where c.concours_id = "concours"."concours_id" and p.paiement_statut = 'REUSSI')`,
  }).from(concours).where(eq(concours.universiteId, universiteId)).orderBy(desc(concours.creeLe));
  return {
    concoursOuverts: await compte(concours, and(eq(concours.universiteId, universiteId), eq(concours.statut, "OUVERT"))),
    candidatures: cand.total, candidaturesPayees: cand.payees, admis: cand.admis,
    etudiantsInscrits: await compte(inscriptions, and(eq(inscriptions.universiteId, universiteId), eq(inscriptions.statut, "VALIDEE"))),
    questionsNouvelles: await compte(questionsVisiteurs, and(eq(questionsVisiteurs.universiteId, universiteId), eq(questionsVisiteurs.statut, "NOUVELLE"))),
    totalEncaisse: enc.total, parConcours,
  };
}

export type FiltresPaiements = { statut?: string; objet?: string; du?: string; au?: string };
export async function listerPaiements(universiteId: string, f: FiltresPaiements) {
  const cond = and(
    eq(paiements.universiteId, universiteId),
    f.statut ? eq(paiements.statut, f.statut as typeof paiements.$inferSelect.statut) : undefined,
    f.objet ? eq(paiements.objet, f.objet as typeof paiements.$inferSelect.objet) : undefined,
    f.du ? gte(paiements.creeLe, new Date(f.du)) : undefined,
    f.au ? lte(paiements.creeLe, new Date(`${f.au}T23:59:59`)) : undefined,
  );
  const lignes = await db.select({
    id: paiements.id, creeLe: paiements.creeLe, objet: paiements.objet, montant: paiements.montant, statut: paiements.statut,
    methode: paiements.methode, referenceExterne: paiements.referenceExterne, erreur: paiements.erreur, montantRecu: paiements.montantRecu,
    nom: utilisateurs.nom, prenom: utilisateurs.prenom, email: utilisateurs.email,
  }).from(paiements).innerJoin(utilisateurs, eq(paiements.utilisateurId, utilisateurs.id)).where(cond)
    .orderBy(desc(paiements.creeLe)).limit(500);
  const [t] = await db.select({ total: sql<number>`coalesce(sum(${paiements.montant}) filter (where ${paiements.statut} = 'REUSSI'),0)::int` })
    .from(paiements).where(cond);
  return { lignes, totalEncaisse: t.total };
}

export async function marquerRembourse(universiteId: string, id: string) {
  const [p] = await db.update(paiements).set({ statut: "REMBOURSE" })
    .where(and(eq(paiements.id, id), eq(paiements.universiteId, universiteId), eq(paiements.statut, "ANOMALIE"))).returning();
  if (!p) throw RegleMetier("Seul un paiement en anomalie peut être marqué remboursé");
  return p;
}

// ---------- UC15 ----------
export type FiltresListe = { concoursId?: string; statut?: string; parcoursId?: string; niveau?: string; annee?: string; q?: string };

const colonnesCandidats: Colonne[] = [
  { cle: "numeroDossier", titre: "N° dossier", largeur: 26 }, { cle: "nom", titre: "Nom" }, { cle: "prenom", titre: "Prénom" },
  { cle: "email", titre: "Email", largeur: 28 }, { cle: "telephone", titre: "Téléphone", largeur: 14 },
  { cle: "serieBac", titre: "Série bac", largeur: 10 }, { cle: "anneeBac", titre: "Année bac", largeur: 10 },
  { cle: "concours", titre: "Concours", largeur: 30 }, { cle: "statut", titre: "Statut", largeur: 20 },
  { cle: "note", titre: "Note", largeur: 8 }, { cle: "rang", titre: "Rang", largeur: 8 },
];
const colonnesEtudiants: Colonne[] = [
  { cle: "matricule", titre: "Matricule", largeur: 18 }, { cle: "nom", titre: "Nom" }, { cle: "prenom", titre: "Prénom" },
  { cle: "email", titre: "Email", largeur: 28 }, { cle: "telephone", titre: "Téléphone", largeur: 14 },
  { cle: "parcours", titre: "Parcours", largeur: 28 }, { cle: "niveau", titre: "Niveau", largeur: 8 },
  { cle: "anneeUniversitaire", titre: "Année", largeur: 12 }, { cle: "valideeLe", titre: "Inscrit le", largeur: 12 },
];

const recherche = (q?: string) => q
  ? or(ilike(utilisateurs.nom, `%${q}%`), ilike(utilisateurs.prenom, `%${q}%`), ilike(utilisateurs.email, `%${q}%`))
  : undefined;

export async function listeCandidats(universiteId: string, f: FiltresListe) {
  return db.select({
    id: candidatures.id, utilisateurId: utilisateurs.id, numeroDossier: candidatures.numeroDossier, nom: utilisateurs.nom, prenom: utilisateurs.prenom,
    email: utilisateurs.email, telephone: utilisateurs.telephone, serieBac: candidatures.serieBac, anneeBac: candidatures.anneeBac,
    concours: concours.titre, statut: candidatures.statut, note: candidatures.note, rang: candidatures.rang,
  }).from(candidatures)
    .innerJoin(concours, eq(candidatures.concoursId, concours.id))
    .innerJoin(utilisateurs, eq(candidatures.candidatId, utilisateurs.id))
    .where(and(
      eq(concours.universiteId, universiteId), // RG20 : uniquement l'université de l'utilisateur
      f.concoursId ? eq(concours.id, f.concoursId) : undefined,
      f.statut ? eq(candidatures.statut, f.statut as typeof candidatures.$inferSelect.statut) : undefined,
      f.q ? or(recherche(f.q), ilike(candidatures.numeroDossier, `%${f.q}%`)) : undefined,
    )).orderBy(asc(concours.titre), asc(candidatures.rang), asc(utilisateurs.nom));
}

export async function listeEtudiants(universiteId: string, f: FiltresListe) {
  const lignes = await db.select({
    id: inscriptions.id, utilisateurId: utilisateurs.id, matricule: inscriptions.matricule, nom: utilisateurs.nom, prenom: utilisateurs.prenom,
    email: utilisateurs.email, telephone: utilisateurs.telephone, parcours: parcours.nom, niveau: inscriptions.niveau,
    anneeUniversitaire: inscriptions.anneeUniversitaire, valideeLe: inscriptions.valideeLe,
  }).from(inscriptions)
    .innerJoin(utilisateurs, eq(inscriptions.etudiantId, utilisateurs.id))
    .innerJoin(parcours, eq(inscriptions.parcoursId, parcours.id))
    .where(and(
      eq(inscriptions.universiteId, universiteId), eq(inscriptions.statut, "VALIDEE"),
      f.parcoursId ? eq(inscriptions.parcoursId, f.parcoursId) : undefined,
      f.niveau ? eq(inscriptions.niveau, f.niveau as typeof inscriptions.$inferSelect.niveau) : undefined,
      f.annee ? eq(inscriptions.anneeUniversitaire, f.annee) : undefined,
      f.q ? or(recherche(f.q), ilike(inscriptions.matricule, `%${f.q}%`)) : undefined,
    )).orderBy(asc(parcours.nom), asc(utilisateurs.nom));
  return lignes.map((l) => ({ ...l, valideeLe: l.valideeLe?.toISOString().slice(0, 10) ?? "" }));
}

export async function exporter(universiteId: string, utilisateurId: string, liste: "CANDIDATS" | "ETUDIANTS",
  format: "XLSX" | "CSV", f: FiltresListe) {
  const lignes: Record<string, unknown>[] = liste === "CANDIDATS"
    ? (await listeCandidats(universiteId, f)).map((l) => ({ ...l, note: l.note === null ? "" : Number(l.note) }))
    : await listeEtudiants(universiteId, f);
  if (!lignes) throw Introuvable();
  const colonnes = liste === "CANDIDATS" ? colonnesCandidats : colonnesEtudiants;
  await db.insert(journalExports).values({ universiteId, utilisateurId, liste, format, filtres: f, nbLignes: lignes.length }); // RG20
  const base = `${liste.toLowerCase()}-${new Date().toISOString().slice(0, 10)}`;
  return format === "XLSX"
    ? { nom: `${base}.xlsx`, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        contenu: await versXlsx(liste === "CANDIDATS" ? "Candidats" : "Étudiants", colonnes, lignes) }
    : { nom: `${base}.csv`, type: "text/csv; charset=utf-8", contenu: Buffer.from(versCsv(colonnes, lignes), "utf-8") };
}
