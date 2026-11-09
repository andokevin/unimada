import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import type { Role } from "./api/types";
import { Chargement } from "./composants/Chargement";
import { MiseEnPageBackOffice } from "./composants/MiseEnPageBackOffice";
import { MiseEnPagePublique } from "./composants/MiseEnPagePublique";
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

/** Routes du back-office et rôles autorisés (ADMIN_UNIV hérite de SCOLARITE et COMMUNICATION). */
const ROUTES_ADMIN: { chemin: string | null; roles: Role[] }[] = [
  { chemin: null, roles: ["SCOLARITE"] }, // tableau de bord
  { chemin: "concours/*", roles: ["SCOLARITE"] },
  { chemin: "candidats", roles: ["SCOLARITE"] },
  { chemin: "etudiants", roles: ["SCOLARITE"] },
  { chemin: "paiements", roles: ["SCOLARITE"] },
  { chemin: "publications", roles: ["COMMUNICATION"] },
  { chemin: "faq", roles: ["COMMUNICATION"] },
  { chemin: "questions", roles: ["COMMUNICATION"] },
  { chemin: "emails", roles: ["COMMUNICATION", "SCOLARITE"] },
  { chemin: "parametres", roles: ["ADMIN_UNIV"] },
  { chemin: "personnel", roles: ["ADMIN_UNIV"] },
  { chemin: "universites", roles: ["SUPER_ADMIN"] },
];

export default function App() {
  return (
    <Suspense fallback={<Chargement pleinePage />}>
      <Routes>
        {/* Public */}
        <Route path="/connexion" element={<PageConnexion />} />
        <Route element={<MiseEnPagePublique />}>
          <Route path="/" element={<PageAccueil />} />
          <Route path="/verifier/:code?" element={<PageVerifier />} />
          <Route path="/paiement/retour" element={<RouteProtegee roles={["CANDIDAT", "ETUDIANT"]}><PageRetourPaiement /></RouteProtegee>} />
        </Route>
        <Route path="/u/:slug" element={<MiseEnPagePublique />}>
          <Route index element={<PageVitrine />} />
          <Route path="parcours/:id" element={<PageParcours />} />
          <Route path="publications/:id" element={<PagePublication />} />
          <Route path="concours/:id" element={<PageConcours />} />
          <Route path="*" element={<PageIntrouvable />} />
        </Route>

        {/* Espace candidat / étudiant */}
        <Route path="/espace" element={<RouteProtegee roles={["CANDIDAT", "ETUDIANT"]} />}>
          <Route element={<MiseEnPagePublique />}>
            <Route index element={<PageEspace />} />
            <Route path="candidatures/:cid/inscription" element={<PageFormulaireInscription />} />
            <Route path="inscriptions/:id" element={<PageInscription />} />
            <Route path="inscriptions/:id/fiche" element={<PageFicheImprimable />} />
            <Route path="documents/:id" element={<PageDocument />} />
            <Route path="*" element={<PageIntrouvable />} />
          </Route>
        </Route>

        {/* Back-office */}
        <Route path="/admin" element={<RouteProtegee roles={PERSONNEL} />}>
          <Route element={<MiseEnPageBackOffice />}>
            {ROUTES_ADMIN.map(({ chemin, roles }) => (
              <Route key={chemin ?? "index"} element={<RouteProtegee roles={roles} />}>
                {chemin === null ? <Route index element={<PageAVenir />} /> : <Route path={chemin} element={<PageAVenir />} />}
              </Route>
            ))}
            <Route path="*" element={<PageIntrouvable />} />
          </Route>
        </Route>

        <Route path="*" element={<PageIntrouvable />} />
      </Routes>
    </Suspense>
  );
}
