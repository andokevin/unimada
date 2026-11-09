import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import { useVitrine } from "../api/public";
import { accueilDuRole, useAuth } from "../contexte/Auth";
import { classesBouton } from "./Bouton";
import { Chargement } from "./Chargement";
import { Icone, type NomIcone } from "./Icone";
import { Logo } from "./Logo";

/** Conteneur de page : pleine largeur jusqu'à 1440 px, marges latérales responsives (jamais de colonne étroite). */
export function Conteneur({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`w-full max-w-page mx-auto px-4 sm:px-6 lg:px-10 ${className}`}>{children}</div>;
}

/** Écrans pas encore refondus : gardent provisoirement leur colonne de lecture. */
export function Etroit({ children }: { children: ReactNode }) {
  return <Conteneur className="py-4 lg:py-8"><div className="max-w-flux mx-auto">{children}</div></Conteneur>;
}

interface Lien { vers: string; libelle: string; icone: NomIcone }

function useLiens() {
  const params = useParams();
  const { utilisateur, universite } = useAuth();
  // Dans l'espace candidat, l'« accueil » de l'université est la vitrine de son université.
  const slug = params.slug ?? (utilisateur && ["CANDIDAT", "ETUDIANT"].includes(utilisateur.role) ? universite?.slug : undefined);
  const espace = utilisateur ? accueilDuRole(utilisateur.role) : "/connexion";
  const navigation: Lien[] = [
    { vers: "/", libelle: "Accueil", icone: "batiment" },
    { vers: "/#universites", libelle: "Universités & Établissements", icone: "diplome" },
    { vers: "/?statut=ouverts#universites", libelle: "Concours & Inscriptions", icone: "concours" },
    { vers: "/verifier", libelle: "Vérifier un document", icone: "succes" },
    { vers: slug ? `/u/${slug}#faq` : "/#aide", libelle: "Aide & FAQ", icone: "aide" },
  ];
  return { slug, espace, navigation };
}

/** Gabarit des pages publiques et de l'espace candidat : en-tête, contenu pleine largeur, pied de page. */
export function MiseEnPagePublique() {
  const { slug, espace, navigation } = useLiens();
  const { data } = useVitrine(slug);
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [location.pathname, location.hash, location.search]);

  const { pathname, search, hash } = location;
  const accueil = pathname === "/";
  const actif = (l: Lien) => {
    switch (l.libelle) {
      case "Accueil": return accueil && !search && !hash;
      case "Universités & Établissements": return accueil && hash === "#universites" && !search.includes("statut=ouverts");
      case "Concours & Inscriptions": return accueil && search.includes("statut=ouverts");
      case "Vérifier un document": return pathname.startsWith("/verifier");
      default: return hash === "#faq" || hash === "#aide";
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-surface-lowest border-b border-bordure shadow-carte no-print">
        <Conteneur className="h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <Logo sousTitre={data?.universite.sigle ? `${data.universite.sigle} · Universités de Madagascar` : undefined} />
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2" aria-label="Navigation principale">
            {navigation.map((l) => (
              <Link key={l.libelle} to={l.vers} aria-current={actif(l) ? "page" : undefined}
                className={`px-3 min-h-[44px] inline-flex items-center rounded-lg text-label-md border-b-2 ${actif(l) ? "text-secondary border-secondary" : "text-on-surface-variant border-transparent hover:text-primary-container"}`}>
                {l.libelle}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to={espace} className={`hidden sm:inline-flex ${classesBouton({ variante: "institutionnel", taille: "md" })}`}>
              <Icone nom="cadenas" taille={18} /> Mon espace
            </Link>
            <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="menu-mobile"
              className="lg:hidden w-11 h-11 flex items-center justify-center rounded-lg text-primary-container hover:bg-surface-low" aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"}>
              <Icone nom={menu ? "fermer" : "menu"} />
            </button>
          </div>
        </Conteneur>
        {menu && (
          <nav id="menu-mobile" className="lg:hidden border-t border-bordure bg-surface-lowest" aria-label="Navigation principale">
            <Conteneur className="py-2 flex flex-col">
              {navigation.map((l) => (
                <Link key={l.libelle} to={l.vers} className="flex items-center gap-3 min-h-[48px] px-2 rounded-lg text-label-lg text-primary-container hover:bg-surface-low">
                  <Icone nom={l.icone} taille={20} className="text-secondary" /> {l.libelle}
                </Link>
              ))}
              <Link to={espace} className={`mt-2 mb-1 ${classesBouton({ variante: "institutionnel", taille: "lg", pleineLargeur: true })}`}>
                <Icone nom="cadenas" taille={18} /> Mon espace
              </Link>
            </Conteneur>
          </nav>
        )}
      </header>

      <main className="flex-1 w-full pb-20 lg:pb-0">
        <Suspense fallback={<Chargement />}>
          <Outlet />
        </Suspense>
      </main>

      <PiedDePage espace={espace} />

      {/* Barre de navigation basse (téléphone), reprise des maquettes mobiles ; l'espace a ses propres onglets */}
      <nav className={`${pathname.startsWith("/espace") ? "hidden" : "lg:hidden"} fixed bottom-0 inset-x-0 z-30 bg-surface-lowest border-t border-bordure no-print`} aria-label="Raccourcis">
        <div className="flex items-stretch justify-around h-16" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {[
            { vers: slug ? `/u/${slug}` : "/", libelle: "Accueil", icone: "batiment" as NomIcone, fin: true },
            { vers: slug ? `/u/${slug}#concours` : "/?statut=ouverts#universites", libelle: "Concours", icone: "concours" as NomIcone },
            { vers: espace, libelle: "Mon espace", icone: "personne" as NomIcone },
            { vers: "/verifier", libelle: "Vérifier", icone: "succes" as NomIcone },
          ].map((l) => (
            <NavLink key={l.libelle} to={l.vers} end={l.fin}
              className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 min-w-[44px] text-label-sm ${isActive && !l.vers.includes("#") && !l.vers.includes("?") ? "text-secondary" : "text-on-surface-variant"}`}>
              <Icone nom={l.icone} taille={22} />
              {l.libelle}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

function PiedDePage({ espace }: { espace: string }) {
  return (
    <footer id="aide" className="bg-surface-lowest border-t border-bordure no-print scroll-mt-20">
      <Conteneur className="py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="text-body-md text-on-surface-variant">
            Plateforme des concours et inscriptions universitaires : candidature en ligne, paiement par Mobile Money
            et documents vérifiables par QR code.
          </p>
        </div>
        <div>
          <h2 className="text-label-md text-primary-container mb-3">Services</h2>
          <ul className="flex flex-col gap-1 text-body-md">
            {[["/#universites", "Universités & établissements"], ["/?statut=ouverts#universites", "Concours ouverts"], [espace, "Mon espace"], ["/verifier", "Vérifier un document"]].map(([v, l]) => (
              <li key={l}><Link to={v} className="inline-flex min-h-[36px] items-center text-on-surface-variant hover:text-secondary">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-label-md text-primary-container mb-3">Paiements intégrés</h2>
          <p className="text-body-md text-on-surface-variant mb-3">Frais de concours et d'inscription réglés en ligne, reçu délivré automatiquement :</p>
          <div className="flex flex-wrap gap-1.5">
            <span className="bg-mvola text-black text-label-sm px-2 py-1 rounded">MVola</span>
            <span className="bg-orange text-white text-label-sm px-2 py-1 rounded">Orange Money</span>
            <span className="bg-airtel text-white text-label-sm px-2 py-1 rounded">Airtel Money</span>
          </div>
        </div>
        <div>
          <h2 className="text-label-md text-primary-container mb-3">Aide</h2>
          <p className="text-body-md text-on-surface-variant">
            Une question sur un concours ou une inscription ? Utilisez le formulaire « Poser une question » sur la page
            de l'université concernée : la réponse vous est envoyée par email.
          </p>
        </div>
      </Conteneur>
      <div className="border-t border-bordure">
        <Conteneur className="py-4 flex flex-col sm:flex-row gap-2 justify-between text-body-sm text-on-surface-variant">
          <span>© {new Date().getFullYear()} UniMada</span>
          <span>Plateforme des concours et inscriptions universitaires</span>
        </Conteneur>
      </div>
    </footer>
  );
}
