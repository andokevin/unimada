import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useAnnuaire, type Annuaire } from "../../api/public";
import { accueilDuRole, useAuth } from "../../contexte/Auth";
import { Bouton, LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { Icone, type NomIcone } from "../../composants/Icone";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { CarteUniversite } from "../../composants/accueil/CarteUniversite";

const TYPES = [["", "Tous les établissements"], ["PUBLIQUE", "Établissements publics"], ["PRIVEE", "Établissements privés"]];
const STATUTS = [["", "Tous les statuts"], ["ouverts", "Concours ouverts"]];

// Accueil : annuaire des universités (maquette « liste des universités »), données réelles de /api/public/universites
export default function PageAccueil() {
  const [params, setParams] = useSearchParams();
  const filtres = { q: params.get("q") ?? undefined, type: params.get("type") ?? undefined, statut: params.get("statut") ?? undefined, page: params.get("page") ?? undefined };
  const { data, isPending, error, refetch, isFetching } = useAnnuaire(filtres);
  const { hash } = useLocation();

  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [data, hash]);

  /** Met à jour un ou plusieurs filtres et revient à la page 1 (sauf changement de page). */
  const changer = (maj: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(maj)) if (v) p.set(k, v); else p.delete(k);
    if (!("page" in maj)) p.delete("page");
    setParams(p, { replace: true });
  };

  return (
    <>
      <Bandeau data={data} filtres={filtres} onRecherche={changer} />
      <Conteneur className="py-6 lg:py-10">
        <div id="universites" className="grid grid-cols-1 lg:grid-cols-12 gap-6 scroll-mt-24">
          <aside className="lg:col-span-4 xl:col-span-3 flex flex-col gap-4">
            <EncartEspace />
            <Filtres data={data} filtres={filtres} onChanger={changer} />
            <EncartPaiement />
          </aside>
          <section className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4" aria-labelledby="titre-liste">
            <div className="bg-surface-lowest border border-bordure rounded-xl shadow-carte p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-lg bg-surface-low text-primary-container flex items-center justify-center"><Icone nom="batiment" /></span>
                <div>
                  <h2 id="titre-liste" className="text-headline-md text-primary-container">Choisissez votre établissement</h2>
                  {data && <p className="text-body-sm text-on-surface-variant">{data.total} établissement{data.total > 1 ? "s" : ""}{filtres.q ? ` pour « ${filtres.q} »` : ""}{isFetching ? " · mise à jour…" : ""}</p>}
                </div>
              </div>
            </div>
            {isPending ? <Chargement /> : error ? <ErreurChargement erreur={error} reessayer={refetch} /> : data.universites.length === 0 ? (
              <div className="bg-surface-lowest border border-bordure rounded-xl">
                <EtatVide icone="recherche" titre="Aucun établissement ne correspond à votre recherche">
                  <Bouton variante="secondaire" taille="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Effacer les filtres</Bouton>
                </EtatVide>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
                  {data.universites.map((u) => <CarteUniversite key={u.slug} u={u} />)}
                </div>
                <Pagination data={data} onPage={(n) => changer({ page: String(n) })} />
              </>
            )}
            <EncartVerification />
          </section>
        </div>
      </Conteneur>
    </>
  );
}

function Bandeau({ data, filtres, onRecherche }: { data?: Annuaire; filtres: Record<string, string | undefined>; onRecherche: (m: Record<string, string | undefined>) => void }) {
  const [q, setQ] = useState(filtres.q ?? "");
  const [type, setType] = useState(filtres.type ?? "");
  const [statut, setStatut] = useState(filtres.statut ?? "");
  useEffect(() => { setQ(filtres.q ?? ""); setType(filtres.type ?? ""); setStatut(filtres.statut ?? ""); }, [filtres.q, filtres.type, filtres.statut]);

  function soumettre(e: FormEvent) {
    e.preventDefault();
    onRecherche({ q: q.trim() || undefined, type: type || undefined, statut: statut || undefined });
    document.getElementById("universites")?.scrollIntoView({ behavior: "smooth" });
  }

  const i = data?.indicateurs;
  return (
    <section className="relative overflow-hidden bg-primary-container text-white">
      {/* Trame géométrique légère (SVG, aucune image) */}
      <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" aria-hidden="true">
        <defs>
          <pattern id="trame" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.75" />
            <circle cx="24" cy="24" r="1.5" fill="currentColor" opacity="0.4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#trame)" />
      </svg>
      <Conteneur className="relative py-8 lg:py-16 flex flex-col gap-6">
        <span className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-white/10 text-label-sm uppercase text-surface-high">
          <span className="w-2 h-2 rounded-full bg-tertiary-fixe" aria-hidden="true" /> Plateforme des concours et inscriptions universitaires
        </span>
        <div className="max-w-4xl flex flex-col gap-3">
          <h1 className="text-display-mobile lg:text-display text-white">Concours, inscriptions et paiement en ligne</h1>
          <p className="text-body-lg text-surface-highest max-w-3xl">
            Inscrivez-vous aux concours d'entrée des universités, réglez vos frais par Mobile Money et recevez des
            documents vérifiables par QR code, sans vous déplacer.
          </p>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Indicateur icone="batiment" valeur={i ? String(i.universites) : "…"} libelle={i ? `Établissements (${i.publiques} public${i.publiques > 1 ? "s" : ""}, ${i.privees} privé${i.privees > 1 ? "s" : ""})` : "Établissements"} />
          <Indicateur icone="concours" valeur={i ? String(i.concoursOuverts) : "…"} libelle={`Concours ouvert${(i?.concoursOuverts ?? 0) > 1 ? "s" : ""}`} />
          <Indicateur icone="paiement" valeur="Mobile Money" libelle="MVola, Orange Money, Airtel Money" accent />
          <Indicateur icone="qr" valeur="QR code" libelle="Reçus et certificats vérifiables" />
        </ul>
        <form onSubmit={soumettre} role="search" className="bg-surface-lowest rounded-xl shadow-flottant p-2 grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-2 text-on-surface">
          <label className="relative flex items-center">
            <span className="sr-only">Rechercher une université, un sigle ou une mention</span>
            <Icone nom="recherche" className="absolute left-3 text-outline" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Rechercher une université, un sigle, une mention (ex. Informatique)"
              className="w-full min-h-[48px] pl-10 pr-3 rounded-lg bg-surface-lowest text-body-lg placeholder:text-outline border border-transparent focus:border-secondary focus:outline-none" />
          </label>
          <ChoixBandeau label="Type d'établissement" valeur={type} onChange={setType} options={TYPES} />
          <ChoixBandeau label="Statut des concours" valeur={statut} onChange={setStatut} options={STATUTS} />
          <Bouton type="submit" taille="lg" iconeApres="flecheDroite">Rechercher</Bouton>
        </form>
      </Conteneur>
    </section>
  );
}

function Indicateur({ icone, valeur, libelle, accent }: { icone: NomIcone; valeur: string; libelle: string; accent?: boolean }) {
  return (
    <li className="flex items-center gap-3 bg-white/10 rounded-lg p-3 min-w-0">
      <span className={`w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0 ${accent ? "text-tertiary-fixe" : "text-white"}`}><Icone nom={icone} /></span>
      <span className="min-w-0">
        <span className="block font-titre text-headline-sm font-bold text-white tnum">{valeur}</span>
        <span className="block text-body-sm text-surface-high">{libelle}</span>
      </span>
    </li>
  );
}

function ChoixBandeau({ label, valeur, onChange, options }: { label: string; valeur: string; onChange: (v: string) => void; options: string[][] }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select value={valeur} onChange={(e) => onChange(e.target.value)}
        className="w-full md:w-auto min-h-[48px] pl-3 pr-9 rounded-lg bg-surface-low border border-bordure text-body-md text-primary-container appearance-none focus:border-secondary focus:outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <Icone nom="chevronBas" taille={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
    </label>
  );
}

function Panneau({ titre, icone, children }: { titre: string; icone: NomIcone; children: ReactNode }) {
  return (
    <div className="bg-surface-lowest border border-bordure rounded-xl shadow-carte p-4 flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-headline-sm text-primary-container"><Icone nom={icone} className="text-secondary" />{titre}</h2>
      {children}
    </div>
  );
}

function EncartEspace() {
  const { utilisateur } = useAuth();
  return (
    <Panneau titre="Déjà candidat ou étudiant ?" icone="personne">
      <p className="text-body-md text-on-surface-variant">Suivez votre dossier, payez vos frais et téléchargez vos reçus et votre certificat.</p>
      <LienBouton to={utilisateur ? accueilDuRole(utilisateur.role) : "/connexion"} variante="institutionnel" taille="lg" pleineLargeur icone="cadenas">Accéder à mon espace</LienBouton>
      <LienBouton to="/verifier" variante="secondaire" taille="lg" pleineLargeur icone="succes">Vérifier un document</LienBouton>
    </Panneau>
  );
}

function EncartPaiement() {
  return (
    <Panneau titre="Paiement par Mobile Money" icone="paiement">
      <p className="text-body-md text-on-surface-variant">Frais de concours et d'inscription réglés en ligne ; le reçu est délivré dès la confirmation de l'opérateur.</p>
      <div className="flex flex-wrap gap-1.5">
        <span className="bg-mvola text-black text-label-sm px-2 py-1 rounded-full">MVola</span>
        <span className="bg-orange text-white text-label-sm px-2 py-1 rounded-full">Orange Money</span>
        <span className="bg-airtel text-white text-label-sm px-2 py-1 rounded-full">Airtel Money</span>
      </div>
    </Panneau>
  );
}

function Filtres({ data, filtres, onChanger }: { data?: Annuaire; filtres: Record<string, string | undefined>; onChanger: (m: Record<string, string | undefined>) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const actifs = [filtres.type, filtres.statut, filtres.q].filter(Boolean).length;
  const i = data?.indicateurs;
  const types: [string, string, number | undefined][] = [["", "Tous", i?.universites], ["PUBLIQUE", "Établissements publics", i?.publiques], ["PRIVEE", "Établissements privés", i?.privees]];

  return (
    <div className="bg-surface-lowest border border-bordure rounded-xl shadow-carte">
      {/* Téléphone : panneau repliable ; ordinateur : toujours ouvert */}
      <button type="button" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert} aria-controls="panneau-filtres"
        className="lg:hidden w-full flex items-center justify-between gap-2 min-h-[52px] px-4 text-headline-sm text-primary-container">
        <span className="flex items-center gap-2"><Icone nom="filtre" className="text-secondary" />Filtres{actifs ? ` (${actifs})` : ""}</span>
        <Icone nom="chevronBas" className={`transition-transform ${ouvert ? "rotate-180" : ""}`} />
      </button>
      <div id="panneau-filtres" className={`${ouvert ? "flex" : "hidden"} lg:flex flex-col gap-5 p-4 pt-0 lg:pt-4`}>
        <div className="hidden lg:flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-headline-sm text-primary-container"><Icone nom="filtre" className="text-secondary" />Filtres de recherche</h2>
          {actifs > 0 && <button type="button" onClick={() => onChanger({ q: undefined, type: undefined, statut: undefined })} className="text-label-md text-secondary min-h-[36px]">Réinitialiser</button>}
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-label-sm uppercase text-on-surface-variant mb-1">Type d'établissement</legend>
          {types.map(([v, l, n]) => (
            <label key={v} className="flex items-center gap-3 min-h-[40px] cursor-pointer text-body-md">
              <input type="radio" name="type" checked={(filtres.type ?? "") === v} onChange={() => onChanger({ type: v || undefined })} className="w-5 h-5 accent-secondary" />
              <span className="flex-1">{l}</span>{n !== undefined && <span className="text-body-sm text-on-surface-variant tnum">{n}</span>}
            </label>
          ))}
        </fieldset>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-label-sm uppercase text-on-surface-variant mb-1">Statut des concours</legend>
          {STATUTS.map(([v, l]) => (
            <label key={v} className="flex items-center gap-3 min-h-[40px] cursor-pointer text-body-md">
              <input type="radio" name="statut" checked={(filtres.statut ?? "") === v} onChange={() => onChanger({ statut: v || undefined })} className="w-5 h-5 accent-secondary" />
              {l}
            </label>
          ))}
        </fieldset>
        {data && data.mentions.length > 0 && (
          <div>
            <p className="text-label-sm uppercase text-on-surface-variant mb-2">Mentions</p>
            <div className="flex flex-wrap gap-1.5">
              {data.mentions.map((m) => {
                const actif = filtres.q === m;
                return (
                  <button key={m} type="button" aria-pressed={actif} onClick={() => onChanger({ q: actif ? undefined : m })}
                    className={`min-h-[36px] px-3 rounded-full border text-label-md ${actif ? "bg-secondary text-white border-secondary" : "bg-surface-low text-primary-container border-bordure hover:border-secondary"}`}>
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {actifs > 0 && <Bouton variante="secondaire" className="lg:hidden" onClick={() => onChanger({ q: undefined, type: undefined, statut: undefined })}>Réinitialiser les filtres</Bouton>}
      </div>
    </div>
  );
}

function Pagination({ data, onPage }: { data: Annuaire; onPage: (n: number) => void }) {
  const debut = (data.page - 1) * data.parPage + 1;
  const fin = Math.min(data.page * data.parPage, data.total);
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 bg-surface-lowest border border-bordure rounded-xl px-4 py-3" aria-label="Pagination">
      <p className="text-body-sm text-on-surface-variant tnum">Affichage de {debut} à {fin} sur {data.total} établissement{data.total > 1 ? "s" : ""}</p>
      {data.pages > 1 && (
        <div className="flex items-center gap-1">
          {Array.from({ length: data.pages }, (_, k) => k + 1).map((n) => (
            <button key={n} type="button" onClick={() => onPage(n)} aria-current={n === data.page ? "page" : undefined}
              className={`w-11 h-11 rounded-lg text-label-md tnum ${n === data.page ? "bg-surface-container text-secondary" : "text-on-surface-variant hover:bg-surface-low"}`}>
              {n}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}

function EncartVerification() {
  return (
    <div className="bg-surface-low border border-bordure rounded-xl p-4 lg:p-5 flex flex-col md:flex-row md:items-center gap-4">
      <span className="w-12 h-12 rounded-lg bg-primary-container text-white flex items-center justify-center shrink-0"><Icone nom="bouclier" /></span>
      <div className="flex-1">
        <h2 className="text-headline-sm text-primary-container">Vous avez un reçu ou un certificat UniMada ?</h2>
        <p className="text-body-md text-on-surface-variant">Chaque document porte un QR code et un code de vérification : vérifiez son authenticité en quelques secondes.</p>
      </div>
      <Link to="/verifier" className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-lg bg-primary-container text-white font-titre text-label-md hover:bg-primary">
        Vérifier un document <Icone nom="flecheDroite" taille={16} />
      </Link>
    </div>
  );
}
