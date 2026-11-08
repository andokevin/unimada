// Données de démonstration : 2 universités (pour tester l'isolation multitenant), comptes, structure, concours.
// Mot de passe de tous les comptes : « Unimada2026! »
import bcrypt from "bcryptjs";
import { concours, dansTenant, db, faqs, mentions, parcours, pool, publications, universites, utilisateurs } from "./index.js";

const MDP = "Unimada2026!";

async function creerUniversite(nom: string, sigle: string, slug: string, type: "PUBLIQUE" | "PRIVEE", hash: string) {
  const [u] = await db.insert(universites).values({
    nom, sigle, slug, type, emailContact: `contact@${slug}.mg`, telephoneContact: "034 00 000 00",
    presentation: `${nom} forme des professionnels compétents au service de Madagascar.`,
    historique: `${nom} a été fondée pour répondre au besoin de cadres qualifiés à Madagascar. Depuis sa création, elle a formé des milliers de diplômés aujourd'hui en poste dans les administrations, les entreprises et la recherche.`,
    anneeFondation: slug === "eni" ? 1983 : 2005, adresse: "Fianarantsoa, Madagascar", siteWeb: `https://${slug}.unimada.mg`,
  }).returning();
  const comptes = await db.insert(utilisateurs).values([
    { universiteId: u.id, nom: "RAKOTO", prenom: "Admin", email: `admin@${slug}.mg`, motDePasseHash: hash, role: "ADMIN_UNIV" },
    { universiteId: u.id, nom: "RABE", prenom: "Scolarité", email: `scolarite@${slug}.mg`, motDePasseHash: hash, role: "SCOLARITE" },
    { universiteId: u.id, nom: "RASOA", prenom: "Communication", email: `com@${slug}.mg`, motDePasseHash: hash, role: "COMMUNICATION" },
  ]).returning();
  return { u, com: comptes[2] };
}

async function main() {
  const hash = await bcrypt.hash(MDP, 10);
  await dansTenant("SYSTEME", async () => {
    if (await db.query.universites.findFirst()) {
      console.log("Base déjà initialisée : seed ignoré.");
      return;
    }
    await db.insert(utilisateurs).values({ nom: "UNIMADA", prenom: "Super-admin", email: "superadmin@unimada.mg", motDePasseHash: hash, role: "SUPER_ADMIN" });

    const { u, com } = await creerUniversite("École Nationale d'Informatique (démo)", "ENI", "eni", "PUBLIQUE", hash);
    const [info, mgmt] = await db.insert(mentions).values([
      { universiteId: u.id, code: "INFO", nom: "Informatique", description: "Formation aux sciences et technologies du numérique, de la licence au master." },
      { universiteId: u.id, code: "MGMT", nom: "Management des SI", description: "Gestion et administration des systèmes d'information." },
    ]).returning();
    const [ig, gb] = await db.insert(parcours).values([
      { mentionId: info.id, code: "IG", nom: "Informatique Générale", description: "Développement logiciel, bases de données, réseaux et systèmes.",
        debouches: "Développeur, administrateur de bases de données, chef de projet informatique.",
        conditionsAdmission: "Baccalauréat séries C, D ou S ; réussite au concours d'entrée." },
      { mentionId: info.id, code: "GB", nom: "Génie logiciel et Base de données" },
      { mentionId: mgmt.id, code: "ASR", nom: "Administration des Systèmes et Réseaux" },
    ]).returning();
    const annee = new Date().getFullYear();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const jour = (n: number) => iso(new Date(Date.now() + n * 86_400_000));
    await db.insert(concours).values([
      { universiteId: u.id, parcoursId: ig.id, titre: `Concours d'entrée en L1 Informatique Générale ${annee}`, niveau: "L1",
        description: "Épreuves : mathématiques, logique, français. Ouvert aux bacheliers des séries C, D et S.",
        anneeUniversitaire: `${annee}-${annee + 1}`, nbPlaces: 3, dateOuverture: jour(-10), dateCloture: jour(20), dateEpreuve: jour(30),
        fraisConcours: 20_000, fraisInscription: 150_000, statut: "OUVERT" },
      { universiteId: u.id, parcoursId: gb.id, titre: `Concours d'entrée en M1 Génie logiciel ${annee}`, niveau: "M1",
        anneeUniversitaire: `${annee}-${annee + 1}`, nbPlaces: 2, dateOuverture: jour(-5), dateCloture: jour(25), dateEpreuve: jour(35),
        fraisConcours: 30_000, fraisInscription: 250_000, statut: "OUVERT" },
    ]);
    await db.insert(publications).values([
      { universiteId: u.id, auteurId: com.id, titre: "Ouverture des concours d'entrée", type: "ANNONCE", audience: "PUBLIC",
        contenu: "Les inscriptions aux concours d'entrée sont ouvertes en ligne. Paiement des frais par MVola, Orange Money ou Airtel Money.",
        epinglee: true, statut: "PUBLIEE", publieeLe: new Date() },
      { universiteId: u.id, auteurId: com.id, titre: "Journée portes ouvertes", type: "EVENEMENT", audience: "PUBLIC",
        contenu: "Venez découvrir nos formations et nos laboratoires samedi prochain de 8h à 16h.", statut: "PUBLIEE", publieeLe: new Date() },
    ]);
    await db.insert(faqs).values([
      { universiteId: u.id, ordre: 1, question: "Comment payer les frais de concours ?", reponse: "En ligne, par MVola, Orange Money ou Airtel Money, juste après votre inscription. Vous recevez un reçu vérifiable par QR code." },
      { universiteId: u.id, ordre: 2, question: "Où consulter les résultats ?", reponse: "Sur la vitrine de l'université et dans votre espace candidat. Vous êtes aussi prévenu par email." },
    ]);

    // Deuxième université : sert à vérifier qu'aucune donnée ne fuit entre universités
    const autre = await creerUniversite("Institut Supérieur de Technologie (démo)", "IST", "ist", "PRIVEE", hash);
    const [m2] = await db.insert(mentions).values({ universiteId: autre.u.id, code: "GC", nom: "Génie civil" }).returning();
    await db.insert(parcours).values({ mentionId: m2.id, code: "BTP", nom: "Bâtiment et travaux publics" });
    console.log("Seed terminé. Comptes : superadmin@unimada.mg, admin|scolarite|com@eni.mg, admin|scolarite|com@ist.mg — mot de passe :", MDP);
  });
  await pool.end();
}

main().catch(async (e) => {
  console.error(e);
  await pool.end();
  process.exit(1);
});
