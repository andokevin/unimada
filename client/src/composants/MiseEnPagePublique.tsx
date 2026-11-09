import { Suspense } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { useVitrine } from "../api/public";
import { accueilDuRole, useAuth } from "../contexte/Auth";
import { classesBouton } from "./Bouton";
import { Chargement } from "./Chargement";
import { Icone, type NomIcone } from "./Icone";
import { Logo } from "./Logo";

/** Gabarit des pages publiques : en-tête fixe, contenu centré (768px max), barre de navigation basse sur mobile. */
export function MiseEnPagePublique() {
  const params = useParams();
  const { utilisateur, universite } = useAuth();
  // Dans l'espace candidat, l'« accueil » est la vitrine de son université.
  const slug = params.slug ?? (utilisateur && ["CANDIDAT", "ETUDIANT"].includes(utilisateur.role) ? universite?.slug : undefined);
  const { data } = useVitrine(slug);
  const espace = utilisateur ? accueilDuRole(utilisateur.role) : "/connexion";
  const accueil = slug ? `/u/${slug}` : "/";

  const liens: { vers: string; libelle: string; icone: NomIcone; fin?: boolean }[] = [
    { vers: accueil, libelle: "Accueil", icone: "batiment", fin: true },
    ...(slug ? [{ vers: `/u/${slug}#concours`, libelle: "Concours", icone: "concours" as NomIcone }] : []),
    { vers: espace, libelle: utilisateur ? "Mon espace" : "Connexion", icone: "personne" },
    { vers: "/verifier", libelle: "Vérifier", icone: "succes" },
  ];

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-surface border-b border-bordure no-print">
        <div className="max-w-flux mx-auto h-16 px-4 flex items-center justify-between gap-3">
          <Logo sousTitre={data?.universite.sigle ?? (slug ? "…" : "Accueil")} vers={accueil} />
          <nav className="hidden md:flex items-center gap-1" aria-label="Navigation">
            {liens.slice(0, -1).map((l) => (
              <Link key={l.libelle} to={l.vers} className="px-3 min-h-[44px] inline-flex items-center text-label-lg text-slate-700 hover:text-primary">
                {l.libelle}
              </Link>
            ))}
            <Link to="/verifier" className={classesBouton({ variante: "secondaire", taille: "sm" })}>Vérifier un document</Link>
          </nav>
          <Link to={espace} className="md:hidden w-11 h-11 rounded-full flex items-center justify-center" aria-label={utilisateur ? "Mon espace" : "Se connecter"}>
            <span className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">
              <Icone nom="personne" taille={18} />
            </span>
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-flux mx-auto px-4 pt-4 pb-24 md:pb-10">
        <Suspense fallback={<Chargement />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="hidden md:block border-t border-bordure py-6 text-center text-body-sm text-slate-500 no-print">
        UniMada — concours, inscriptions et paiement Mobile Money des universités de Madagascar
      </footer>

      {/* Barre de navigation basse (mobile) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-bordure no-print" aria-label="Navigation principale">
        <div className="flex items-stretch justify-around h-16" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {liens.map((l) => (
            <NavLink
              key={l.libelle}
              to={l.vers}
              end={l.fin}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center justify-center gap-0.5 min-w-[44px] text-label-sm ${
                  isActive && !l.vers.includes("#") ? "text-primary font-semibold" : "text-on-surface-variant"
                }`
              }
            >
              <Icone nom={l.icone} taille={22} />
              {l.libelle}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
