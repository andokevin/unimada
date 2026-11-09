import { Suspense, useEffect, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { Role } from "../api/types";
import { aUnRole, useAuth } from "../contexte/Auth";
import { Chargement } from "./Chargement";
import { Icone, type NomIcone } from "./Icone";
import { Logo } from "./Logo";

interface EntreeMenu {
  vers: string;
  libelle: string;
  icone: NomIcone;
  roles: Role[];
  groupe: "Scolarité" | "Communication" | "Administration";
}

// ADMIN_UNIV voit les menus SCOLARITE et COMMUNICATION grâce à aUnRole().
const MENU: EntreeMenu[] = [
  { vers: "/admin", libelle: "Tableau de bord", icone: "tableauDeBord", roles: ["SCOLARITE"], groupe: "Scolarité" },
  { vers: "/admin/concours", libelle: "Concours", icone: "concours", roles: ["SCOLARITE"], groupe: "Scolarité" },
  { vers: "/admin/candidats", libelle: "Candidats", icone: "personnes", roles: ["SCOLARITE"], groupe: "Scolarité" },
  { vers: "/admin/etudiants", libelle: "Étudiants", icone: "diplome", roles: ["SCOLARITE"], groupe: "Scolarité" },
  { vers: "/admin/paiements", libelle: "Paiements", icone: "paiement", roles: ["SCOLARITE"], groupe: "Scolarité" },
  { vers: "/admin/publications", libelle: "Publications", icone: "annonce", roles: ["COMMUNICATION"], groupe: "Communication" },
  { vers: "/admin/faq", libelle: "FAQ", icone: "aide", roles: ["COMMUNICATION"], groupe: "Communication" },
  { vers: "/admin/questions", libelle: "Questions des visiteurs", icone: "question", roles: ["COMMUNICATION"], groupe: "Communication" },
  { vers: "/admin/emails", libelle: "Emails groupés", icone: "email", roles: ["COMMUNICATION", "SCOLARITE"], groupe: "Communication" },
  { vers: "/admin/parametres", libelle: "Paramètres université", icone: "parametres", roles: ["ADMIN_UNIV"], groupe: "Administration" },
  { vers: "/admin/formations", libelle: "Mentions et parcours", icone: "diplome", roles: ["ADMIN_UNIV"], groupe: "Administration" },
  { vers: "/admin/personnel", libelle: "Personnel", icone: "personnes", roles: ["ADMIN_UNIV"], groupe: "Administration" },
  { vers: "/admin/universites", libelle: "Universités", icone: "batiment", roles: ["SUPER_ADMIN"], groupe: "Administration" },
];

const LIBELLES_ROLES: Record<Role, string> = {
  SUPER_ADMIN: "Super-admin",
  ADMIN_UNIV: "Administrateur",
  SCOLARITE: "Scolarité",
  COMMUNICATION: "Communication",
  CANDIDAT: "Candidat",
  ETUDIANT: "Étudiant",
};

function Navigation({ role }: { role: Role }) {
  const entrees = MENU.filter((e) => aUnRole(role, e.roles));
  const groupes = [...new Set(entrees.map((e) => e.groupe))];
  return (
    <nav aria-label="Menu principal" className="flex flex-col gap-5">
      {groupes.map((g) => (
        <div key={g} className="flex flex-col gap-1">
          {groupes.length > 1 && <p className="px-3 text-label-sm uppercase tracking-wider text-slate-500">{g}</p>}
          {entrees.filter((e) => e.groupe === g).map((e) => (
            <NavLink
              key={e.vers}
              to={e.vers}
              end={e.vers === "/admin"}
              className={({ isActive }) =>
                `flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-label-lg ${
                  isActive ? "bg-primary-clair text-primary" : "text-slate-700 hover:bg-surface-low"
                }`
              }
            >
              <Icone nom={e.icone} />
              {e.libelle}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function MiseEnPageBackOffice() {
  const { utilisateur, universite, deconnecter } = useAuth();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const location = useLocation();
  const naviguer = useNavigate();

  useEffect(() => setMenuOuvert(false), [location.pathname]);
  if (!utilisateur) return null;

  const sortir = () => {
    deconnecter();
    naviguer("/connexion", { replace: true });
  };
  const sousTitre = universite ? universite.sigle : "Plateforme";

  const profil = (
    <div className="border-t border-bordure pt-4 mt-auto flex flex-col gap-2">
      <div className="flex items-center gap-3 px-3">
        <span className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center text-label-md">
          {(utilisateur.prenom[0] ?? "") + (utilisateur.nom[0] ?? "")}
        </span>
        <div className="min-w-0">
          <p className="text-label-lg truncate">{utilisateur.prenom} {utilisateur.nom}</p>
          <p className="text-body-sm text-slate-500">{LIBELLES_ROLES[utilisateur.role]}</p>
        </div>
      </div>
      <button onClick={sortir} className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-label-lg text-danger hover:bg-danger-fond">
        <Icone nom="deconnexion" /> Se déconnecter
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex print:block print:bg-white">
      {/* Barre latérale (bureau) */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-bordure p-4 gap-6 sticky top-0 h-screen overflow-y-auto">
        <Logo sousTitre={sousTitre} vers="/admin" />
        <Navigation role={utilisateur.role} />
        {profil}
      </aside>

      {/* En-tête (mobile) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-bordure h-16 px-4 flex items-center justify-between no-print">
        <Logo sousTitre={sousTitre} vers="/admin" />
        <button onClick={() => setMenuOuvert(true)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-surface-low" aria-label="Ouvrir le menu">
          <Icone nom="menu" />
        </button>
      </header>

      {/* Tiroir (mobile) : fond uni semi-transparent, sans flou */}
      {menuOuvert && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/60" onClick={() => setMenuOuvert(false)}>
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white p-4 flex flex-col gap-6 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <Logo sousTitre={sousTitre} vers="/admin" />
              <button onClick={() => setMenuOuvert(false)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-surface-low" aria-label="Fermer le menu">
                <Icone nom="fermer" />
              </button>
            </div>
            <Navigation role={utilisateur.role} />
            {profil}
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 px-4 py-5 lg:px-8 lg:py-8">
        <Suspense fallback={<Chargement />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

/** En-tête standard d'une page de back-office. */
export function EnTetePage({ titre, sousTitre, actions }: { titre: string; sousTitre?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
      <div className="min-w-0">
        <h1 className="text-headline-lg text-on-surface">{titre}</h1>
        {sousTitre && <p className="text-body-md text-slate-600 mt-1">{sousTitre}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
