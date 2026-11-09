import { Suspense } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDossier } from "../../api/espace";
import { useAuth } from "../../contexte/Auth";
import { Chargement } from "../Chargement";
import { Icone, type NomIcone } from "../Icone";
import { Conteneur } from "../MiseEnPagePublique";
import { CarteProfil } from "./Blocs";

const LIENS: { vers: string; libelle: string; court: string; icone: NomIcone; fin?: boolean }[] = [
  { vers: "/espace", libelle: "Mon dossier", court: "Dossier", icone: "personne", fin: true },
  { vers: "/espace/pieces", libelle: "Mes pièces", court: "Pièces", icone: "document" },
  { vers: "/espace/paiements", libelle: "Paiements", court: "Paiements", icone: "paiement" },
  { vers: "/espace/documents", libelle: "Documents", court: "Documents", icone: "diplome" },
  { vers: "/espace/annonces", libelle: "Annonces", court: "Annonces", icone: "annonce" },
];

/** Espace candidat / étudiant : barre latérale (ordinateur) ou onglets en bas (téléphone). */
export function MiseEnPageEspace() {
  const { data } = useDossier();
  const { deconnecter } = useAuth();
  const naviguer = useNavigate();
  const compteurs: Record<string, number | undefined> = data ? {
    "/espace/pieces": data.pieces.length,
    "/espace/paiements": data.paiements.length,
    "/espace/documents": data.documents.length,
    "/espace/annonces": data.publications.length,
  } : {};

  return (
    <Conteneur className="py-4 lg:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[272px_minmax(0,1fr)] gap-6 items-start">
        <aside className="hidden lg:flex flex-col gap-4 sticky top-[96px] no-print" aria-label="Mon espace">
          {data && <CarteProfil d={data} />}
          <nav className="bg-surface-lowest rounded-xl border border-bordure shadow-carte p-2" aria-label="Sections de mon espace">
            <ul className="flex flex-col gap-0.5">
              {LIENS.map((l) => (
                <li key={l.vers}>
                  <NavLink to={l.vers} end={l.fin}
                    className={({ isActive }) => `flex items-center gap-3 min-h-[48px] px-3 rounded-lg text-label-lg ${isActive ? "bg-primary-container text-white" : "text-primary-container hover:bg-surface-low"}`}>
                    {({ isActive }) => (
                      <>
                        <Icone nom={l.icone} className={isActive ? "text-tertiary-fixe" : "text-secondary"} />
                        <span className="flex-1">{l.libelle}</span>
                        {compteurs[l.vers] !== undefined && (
                          <span className={`min-w-[24px] px-1.5 py-0.5 rounded-full text-label-sm text-center tnum ${isActive ? "bg-white/15 text-white" : "bg-surface-container text-on-primary-fixed"}`}>{compteurs[l.vers]}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => { deconnecter(); naviguer("/connexion"); }}
              className="mt-1 w-full flex items-center gap-3 min-h-[48px] px-3 rounded-lg text-label-lg text-danger hover:bg-danger-fond border-t border-bordure">
              <Icone nom="deconnexion" /> Se déconnecter
            </button>
          </nav>
        </aside>
        <div className="min-w-0">
          <Suspense fallback={<Chargement />}>
            <Outlet />
          </Suspense>
        </div>
      </div>

      {/* Téléphone : onglets en bas d'écran */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-lowest border-t border-bordure no-print" aria-label="Sections de mon espace">
        <ul className="grid grid-cols-5 h-16" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {LIENS.map((l) => (
            <li key={l.vers} className="flex">
              <NavLink to={l.vers} end={l.fin}
                className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 text-label-sm ${isActive ? "text-secondary" : "text-on-surface-variant"}`}>
                <Icone nom={l.icone} taille={22} />
                {l.court}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </Conteneur>
  );
}
