import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import type { Role } from "./api/types";
import { Chargement } from "./composants/Chargement";
import { MiseEnPageBackOffice } from "./composants/MiseEnPageBackOffice";
import { RouteProtegee } from "./composants/RouteProtegee";

// Chaque page est chargée à la demande : le premier écran reste léger en 3G.
const PageConnexion = lazy(() => import("./pages/public/PageConnexion"));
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
        <Route path="/" element={<PageAVenir />} />
        <Route path="/connexion" element={<PageConnexion />} />
        <Route path="/u/:slug/*" element={<PageAVenir />} />
        <Route path="/verifier/:code?" element={<PageAVenir />} />
        <Route path="/paiement/retour" element={<PageAVenir />} />

        {/* Espace candidat / étudiant */}
        <Route path="/espace/*" element={<RouteProtegee roles={["CANDIDAT", "ETUDIANT"]} />}>
          <Route path="*" element={<PageAVenir />} />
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
