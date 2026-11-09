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
        <div key={g} className="flex flex-col gap-0.5">
          {groupes.length > 1 && <p className="px-3 mb-1 text-label-sm uppercase text-primary-fixe-dim">{g}</p>}
          {entrees.filter((e) => e.groupe === g).map((e) => (
            <NavLink
              key={e.vers}
              to={e.vers}
              end={e.vers === "/admin"}
              className={({ isActive }) =>
                `flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-label-lg ${
                  isActive ? "bg-secondary text-white" : "text-surface-high hover:bg-white/10 hover:text-white"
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

  const initiales = (utilisateur.prenom[0] ?? "") + (utilisateur.nom[0] ?? "");
  const profil = (
    <div className="border-t border-white/15 pt-4 mt-auto flex flex-col gap-1">
      <div className="flex items-center gap-3 px-3 py-1">
        <span className="w-9 h-9 rounded-full bg-secondary text-white flex items-center justify-center text-label-md shrink-0">{initiales}</span>
        <div className="min-w-0">
          <p className="text-label-lg text-white truncate">{utilisateur.prenom} {utilisateur.nom}</p>
          <p className="text-body-sm text-primary-fixe-dim">{LIBELLES_ROLES[utilisateur.role]}</p>
        </div>
      </div>
      <button onClick={sortir} className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-label-lg text-surface-high hover:bg-white/10 hover:text-white">
        <Icone nom="deconnexion" /> Se déconnecter
      </button>
    </div>
  );
  const barre = (
    <div className="flex flex-col gap-6 h-full">
      <Logo sousTitre={sousTitre} vers="/admin" clair />
      <Navigation role={utilisateur.role} />
      {profil}
    </div>
  );

  return (
    <div className="min-h-screen bg-surface print:bg-surface-lowest">
      {/* Barre latérale fixe pleine hauteur (ordinateur) */}
      <aside className="no-print hidden lg:block fixed inset-y-0 left-0 z-30 w-[272px] bg-primary-container p-4 overflow-y-auto" aria-label="Navigation du back-office">
        {barre}
      </aside>

      {/* En-tête (téléphone et tablette) */}
      <header className="lg:hidden sticky top-0 z-30 bg-primary-container h-16 px-4 flex items-center justify-between no-print">
        <Logo sousTitre={sousTitre} vers="/admin" clair />
        <button onClick={() => setMenuOuvert(true)} className="w-11 h-11 flex items-center justify-center rounded-lg text-white hover:bg-white/10" aria-label="Ouvrir le menu">
          <Icone nom="menu" />
        </button>
      </header>

      {/* Tiroir (téléphone) : fond uni semi-transparent, sans flou */}
      {menuOuvert && (
        <div className="lg:hidden fixed inset-0 z-40 bg-primary/50" onClick={() => setMenuOuvert(false)}>
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-primary-container p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setMenuOuvert(false)} className="absolute right-3 top-3 w-11 h-11 flex items-center justify-center rounded-lg text-white hover:bg-white/10" aria-label="Fermer le menu">
              <Icone nom="fermer" />
            </button>
            {barre}
          </div>
        </div>
      )}

      <div className="lg:pl-[272px] print:pl-0">
        {/* Barre supérieure (ordinateur) : contexte de travail */}
        <div className="no-print hidden lg:flex sticky top-0 z-20 h-16 items-center justify-between gap-4 px-8 bg-surface-lowest border-b border-bordure">
          <p className="text-body-md text-on-surface-variant truncate">
            Back-office <span aria-hidden="true">·</span> <strong className="text-primary-container">{universite?.nom ?? "Plateforme UniMada"}</strong>
          </p>
          <span className="inline-flex items-center gap-2 text-label-md text-primary-container">
            <span className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-label-sm">{initiales}</span>
            {LIBELLES_ROLES[utilisateur.role]}
          </span>
        </div>
        <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<Chargement />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

/** En-tête standard d'une page de back-office. */
export function EnTetePage({ titre, sousTitre, actions }: { titre: string; sousTitre?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div className="min-w-0">
        <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">{titre}</h1>
        {sousTitre && <p className="text-body-md text-on-surface-variant mt-1">{sousTitre}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
