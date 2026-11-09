import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import type { Role } from "./api/types";
import { Chargement } from "./composants/Chargement";
import { MiseEnPageBackOffice } from "./composants/MiseEnPageBackOffice";
import { Etroit, MiseEnPagePublique } from "./composants/MiseEnPagePublique";
import { RouteProtegee } from "./composants/RouteProtegee";

// Chaque page est chargée à la demande : le premier écran reste léger en 3G.
const PageConnexion = lazy(() => import("./pages/public/PageConnexion"));
const PageAccueil = lazy(() => import("./pages/public/PageAccueil"));
const PageVitrine = lazy(() => import("./pages/public/PageVitrine"));
const PageParcours = lazy(() => import("./pages/public/PageParcours"));
const PagePublication = lazy(() => import("./pages/public/PagePublication"));
const PageVerifier = lazy(() => import("./pages/public/PageVerifier"));
const PageConcours = lazy(() => import("./pages/public/PageConcours"));
const PageRetourPaiement = lazy(() => import("./pages/public/PageRetourPaiement"));
const PageEspace = lazy(() => import("./pages/espace/PageEspace"));
const PageFormulaireInscription = lazy(() => import("./pages/espace/PageFormulaireInscription"));
const PageInscription = lazy(() => import("./pages/espace/PageInscription"));
const PageFicheImprimable = lazy(() => import("./pages/espace/PageFicheImprimable"));
const PageDocument = lazy(() => import("./pages/espace/PageDocument"));
const PageAVenir = lazy(() => import("./pages/PageAVenir"));
const PageIntrouvable = lazy(() => import("./pages/PageIntrouvable"));

const PERSONNEL: Role[] = ["SUPER_ADMIN", "ADMIN_UNIV", "SCOLARITE", "COMMUNICATION"];

const PageTableauDeBord = lazy(() => import("./pages/admin/PageTableauDeBord"));
const PageListeConcours = lazy(() => import("./pages/admin/PageListeConcours"));
const PageFormulaireConcours = lazy(() => import("./pages/admin/PageFormulaireConcours"));
const PageCandidaturesConcours = lazy(() => import("./pages/admin/PageCandidaturesConcours"));
const PageListeCandidats = lazy(() => import("./pages/admin/PageListeCandidats"));
const PageListeEtudiants = lazy(() => import("./pages/admin/PageListeEtudiants"));
const PagePaiements = lazy(() => import("./pages/admin/PagePaiements"));
const PagePublications = lazy(() => import("./pages/admin/PagePublications"));
const PageFaq = lazy(() => import("./pages/admin/PageFaq"));
const PageQuestions = lazy(() => import("./pages/admin/PageQuestions"));
const PageEmails = lazy(() => import("./pages/admin/PageEmails"));
const PageFormations = lazy(() => import("./pages/admin/PageFormations"));
const PageFichePersonne = lazy(() => import("./pages/admin/PageFichePersonne"));

const SCOLARITE: Role[] = ["SCOLARITE"];
const COMMUNICATION: Role[] = ["COMMUNICATION"];

/** Routes du back-office et rôles autorisés (ADMIN_UNIV hérite de SCOLARITE et COMMUNICATION). */
const ROUTES_ADMIN: { chemin: string | null; roles: Role[]; page: JSX.Element }[] = [
  { chemin: null, roles: SCOLARITE, page: <PageTableauDeBord /> },
  { chemin: "concours", roles: SCOLARITE, page: <PageListeConcours /> },
  { chemin: "concours/nouveau", roles: SCOLARITE, page: <PageFormulaireConcours /> },
  { chemin: "concours/:id/modifier", roles: SCOLARITE, page: <PageFormulaireConcours /> },
  { chemin: "concours/:id", roles: SCOLARITE, page: <PageCandidaturesConcours /> },
  { chemin: "candidats", roles: SCOLARITE, page: <PageListeCandidats /> },
  { chemin: "etudiants", roles: SCOLARITE, page: <PageListeEtudiants /> },
  { chemin: "paiements", roles: SCOLARITE, page: <PagePaiements /> },
  { chemin: "publications", roles: COMMUNICATION, page: <PagePublications /> },
  { chemin: "faq", roles: COMMUNICATION, page: <PageFaq /> },
  { chemin: "questions", roles: COMMUNICATION, page: <PageQuestions /> },
  { chemin: "emails", roles: ["COMMUNICATION", "SCOLARITE"], page: <PageEmails /> },
  { chemin: "formations", roles: ["ADMIN_UNIV"], page: <PageFormations /> },
  { chemin: "parametres", roles: ["ADMIN_UNIV"], page: <PageAVenir /> },
  { chemin: "personnel", roles: ["ADMIN_UNIV"], page: <PageAVenir /> },
  { chemin: "universites", roles: ["SUPER_ADMIN"], page: <PageAVenir /> },
];

export default function App() {
  return (
    <Suspense fallback={<Chargement pleinePage />}>
      <Routes>
        {/* Public */}
        <Route path="/connexion" element={<PageConnexion />} />
        <Route element={<MiseEnPagePublique />}>
          <Route path="/" element={<PageAccueil />} />
          <Route path="/verifier/:code?" element={<Etroit><PageVerifier /></Etroit>} />
          <Route path="/paiement/retour" element={<RouteProtegee roles={["CANDIDAT", "ETUDIANT"]}><Etroit><PageRetourPaiement /></Etroit></RouteProtegee>} />
        </Route>
        <Route path="/u/:slug" element={<MiseEnPagePublique />}>
          <Route index element={<Etroit><PageVitrine /></Etroit>} />
          <Route path="parcours/:id" element={<Etroit><PageParcours /></Etroit>} />
          <Route path="publications/:id" element={<Etroit><PagePublication /></Etroit>} />
          <Route path="concours/:id" element={<Etroit><PageConcours /></Etroit>} />
          <Route path="*" element={<PageIntrouvable />} />
        </Route>

        {/* Espace candidat / étudiant */}
        <Route path="/espace" element={<RouteProtegee roles={["CANDIDAT", "ETUDIANT"]} />}>
          <Route element={<MiseEnPagePublique />}>
            <Route index element={<Etroit><PageEspace /></Etroit>} />
            <Route path="candidatures/:cid/inscription" element={<Etroit><PageFormulaireInscription /></Etroit>} />
            <Route path="inscriptions/:id" element={<Etroit><PageInscription /></Etroit>} />
            <Route path="inscriptions/:id/fiche" element={<Etroit><PageFicheImprimable /></Etroit>} />
            <Route path="documents/:id" element={<Etroit><PageDocument /></Etroit>} />
            <Route path="*" element={<PageIntrouvable />} />
          </Route>
        </Route>

        {/* Back-office */}
        <Route path="/admin" element={<RouteProtegee roles={PERSONNEL} />}>
          <Route element={<MiseEnPageBackOffice />}>
            {ROUTES_ADMIN.map(({ chemin, roles, page }) => (
              <Route key={chemin ?? "index"} element={<RouteProtegee roles={roles} />}>
                {chemin === null ? <Route index element={page} /> : <Route path={chemin} element={page} />}
              </Route>
            ))}
            <Route path="*" element={<PageIntrouvable />} />
          </Route>
        </Route>

        {/* Scolarité : fiche complète d'une personne (UC22), dans la mise en page du back-office */}
        <Route path="/scolarite" element={<RouteProtegee roles={SCOLARITE} />}>
          <Route element={<MiseEnPageBackOffice />}>
            <Route path="personnes/:id" element={<PageFichePersonne />} />
            <Route path="*" element={<PageIntrouvable />} />
          </Route>
        </Route>

        <Route path="*" element={<PageIntrouvable />} />
      </Routes>
    </Suspense>
  );
}
