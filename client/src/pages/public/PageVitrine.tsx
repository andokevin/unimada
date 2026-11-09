import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { useVitrine } from "../../api/public";
import type { ConcoursResume, FormationVitrine, Publication, UniversitePublique } from "../../api/types";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { CarteConcoursPrincipal, CarteContact, EncartVerifier } from "../../composants/vitrine/Colonne";
import { AccordeonFaq, Bloc, CarteConcours, FilAriane, TexteMultiligne, TitreSection } from "../../composants/vitrine/Elements";
import { EnTeteUniversite } from "../../composants/vitrine/EnTeteUniversite";
import { FormulaireQuestion } from "../../composants/vitrine/FormulaireQuestion";
import { formaterDate, libelleTypePublication, urlExterne } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC06 — vitrine d'une université (maquette « détail ENI ») : uniquement les données de GET /api/public/u/:slug
export default function PageVitrine() {
  const { slug = "" } = useParams();
  const { data, isPending, error, refetch } = useVitrine(slug);
  const { hash } = useLocation();

  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [data, hash]);

  const photos = useMemo(() => [
    ...(data?.publications ?? []).filter((p) => p.imageUrl).map((p) => ({ src: p.imageUrl!, titre: p.titre, etiquette: libelleTypePublication(p.type), vers: `/u/${slug}/publications/${p.id}` })),
    ...(data?.formations ?? []).filter((f) => f.imageUrl).map((f) => ({ src: f.imageUrl!, titre: f.parcours, etiquette: `Parcours · ${f.mention}`, vers: `/u/${slug}/parcours/${f.id}` })),
  ], [data, slug]);

  const sections = useMemo(() => [
    { id: "presentation", libelle: "Présentation & actualités" },
    { id: "concours", libelle: `Concours${data ? ` (${data.concours.length})` : ""}` },
    ...(data?.formations.length ? [{ id: "filieres", libelle: "Filières LMD" }] : []),
    ...(photos.length ? [{ id: "campus", libelle: "Vie sur le campus" }] : []),
    { id: "contact", libelle: "Contact & FAQ" },
  ], [data, photos.length]);
  const actif = useSectionActive(sections.map((s) => s.id), !!data);

  if (isPending) return <Chargement pleinePage />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Cette université est introuvable ou n'est plus active." />;
  if (error) return <Conteneur className="py-6"><ErreurChargement erreur={error} reessayer={refetch} /></Conteneur>;

  const { universite: u, concours, formations, publications, faq } = data;
  const principal = [...concours].sort((a, b) => a.dateCloture.localeCompare(b.dateCloture))[0];

  return (
    <Conteneur className="py-4 lg:py-6 flex flex-col gap-4 lg:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilAriane etapes={[{ libelle: "Accueil", vers: "/" }, { libelle: "Universités & Établissements", vers: "/#universites" }, { libelle: u.sigle }]} />
        {principal && <span className="text-body-sm text-on-surface-variant">Année universitaire <strong className="text-primary-container tnum">{principal.anneeUniversitaire}</strong></span>}
      </div>
      <EnTeteUniversite u={u} concoursOuverts={concours.length} />

      <nav aria-label="Sections de la page" className="sticky top-16 lg:top-[72px] z-20 -mx-4 px-4 sm:mx-0 sm:px-0 bg-surface/95 py-2">
        <ul className="flex gap-1 overflow-x-auto bg-surface-lowest border border-bordure rounded-xl p-1 shadow-carte">
          {sections.map((s) => (
            <li key={s.id} className="shrink-0">
              <a href={`#${s.id}`} aria-current={actif === s.id ? "true" : undefined}
                className={`inline-flex items-center min-h-[44px] px-4 rounded-lg text-label-md whitespace-nowrap ${actif === s.id ? "bg-primary-container text-white" : "text-on-surface-variant hover:bg-surface-low"}`}>
                {s.libelle}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          <Presentation slug={slug} u={u} publications={publications} />
          <SectionConcours slug={slug} concours={concours} />
          {formations.length > 0 && <Filieres slug={slug} formations={formations} concours={concours} />}
          {photos.length > 0 && <Campus photos={photos} sigle={u.sigle} />}
          <Bloc id="contact">
            <TitreSection surtitre="Informations et contact" titre="Contact & FAQ" icone="aide" />
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div id="faq" className="scroll-mt-36">
                <h3 className="text-headline-sm text-primary-container mb-3">Foire aux questions</h3>
                {faq.length > 0 ? <AccordeonFaq entrees={faq} /> : <p className="text-body-md text-on-surface-variant">Aucune question fréquente pour le moment.</p>}
              </div>
              <div id="question" className="scroll-mt-36">
                <h3 className="text-headline-sm text-primary-container mb-1">Poser une question</h3>
                <p className="text-body-sm text-on-surface-variant mb-3">Le service de l'université vous répond par email.</p>
                <FormulaireQuestion slug={slug} />
              </div>
            </div>
          </Bloc>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-[148px] flex flex-col gap-4" aria-label="Informations pratiques">
          {principal && <CarteConcoursPrincipal slug={slug} concours={principal} autres={concours.length - 1} />}
          <EncartVerifier sigle={u.sigle} />
          <CarteContact u={u} />
        </aside>
      </div>
    </Conteneur>
  );
}

/** Onglet actif = section la plus haute visible sous la barre d'onglets. */
function useSectionActive(ids: string[], pret: boolean) {
  const [actif, setActif] = useState(ids[0]);
  const cle = ids.join(",");
  useEffect(() => {
    if (!pret) return;
    const visibles = new Map<string, boolean>();
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((e) => visibles.set(e.target.id, e.isIntersecting));
      const premier = cle.split(",").find((id) => visibles.get(id));
      if (premier) setActif(premier);
    }, { rootMargin: "-150px 0px -55% 0px" });
    cle.split(",").forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [cle, pret]);
  return actif;
}

function Presentation({ slug, u, publications }: { slug: string; u: UniversitePublique; publications: Publication[] }) {
  const [une, ...autres] = publications;
  return (
    <div id="presentation" className="flex flex-col gap-6 scroll-mt-36">
      {une && <PublicationALaUne slug={slug} p={une} />}
      {autres.length > 0 && (
        <section aria-labelledby="titre-actualites">
          <h2 id="titre-actualites" className="text-headline-md text-primary-container mb-3">Actualités</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {autres.map((p) => <CartePublication key={p.id} slug={slug} p={p} />)}
          </div>
        </section>
      )}
      {(u.historique?.trim() || u.anneeFondation || u.siteWeb) && (
        <Bloc>
          <TitreSection surtitre="Notre histoire" titre="Historique" icone="batiment" />
          <div className="grid grid-cols-1 md:grid-cols-[1fr_14rem] gap-6">
            <TexteMultiligne texte={u.historique} className="text-body-lg text-on-surface-variant" />
            <dl className="flex flex-col gap-3 bg-surface-low rounded-lg p-4 h-fit">
              {u.anneeFondation && <div><dt className="text-label-sm uppercase text-on-surface-variant">Fondation</dt><dd className="text-headline-md text-primary-container tnum">{u.anneeFondation}</dd></div>}
              {u.adresse && <div><dt className="text-label-sm uppercase text-on-surface-variant">Adresse</dt><dd className="text-body-md text-primary-container">{u.adresse}</dd></div>}
              {u.siteWeb && <div><dt className="text-label-sm uppercase text-on-surface-variant">Site web</dt><dd><a href={urlExterne(u.siteWeb)} target="_blank" rel="noopener noreferrer" className="text-body-md text-secondary underline break-all">{u.siteWeb.replace(/^https?:\/\//, "")}</a></dd></div>}
            </dl>
          </div>
        </Bloc>
      )}
    </div>
  );
}

function Badges({ p }: { p: Publication }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
      {p.epinglee && <span className="bg-alerte-fond text-alerte px-2 py-0.5 rounded-full text-label-sm uppercase">Important</span>}
      <span className="text-label-md text-secondary">{libelleTypePublication(p.type)}</span>
      <span aria-hidden="true">·</span>
      <span>{formaterDate(p.publieeLe ?? p.creeLe)}</span>
    </div>
  );
}

function PublicationALaUne({ slug, p }: { slug: string; p: Publication }) {
  return (
    <article className="bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden">
      {p.imageUrl && <img src={p.imageUrl} alt={p.titre} width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />}
      <div className="p-4 lg:p-6 flex flex-col gap-2">
        <Badges p={p} />
        <h2 className="text-headline-md lg:text-headline-lg text-primary-container">{p.titre}</h2>
        <p className="text-body-lg text-on-surface-variant whitespace-pre-line line-clamp-4">{p.contenu}</p>
        <Link to={`/u/${slug}/publications/${p.id}`} className="self-start inline-flex items-center gap-1 min-h-[44px] text-label-md text-secondary">
          {p.type === "RESULTAT_CONCOURS" ? "Voir les résultats" : "Lire la suite"} <Icone nom="flecheDroite" taille={16} />
        </Link>
      </div>
    </article>
  );
}

function CartePublication({ slug, p }: { slug: string; p: Publication }) {
  return (
    <article className="bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden flex flex-col">
      {p.imageUrl && <img src={p.imageUrl} alt={p.titre} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <Badges p={p} />
        <h3 className="text-headline-sm text-primary-container">{p.titre}</h3>
        <p className="text-body-md text-on-surface-variant line-clamp-3 whitespace-pre-line">{p.contenu}</p>
        <Link to={`/u/${slug}/publications/${p.id}`} className="mt-auto self-start inline-flex items-center gap-1 min-h-[44px] text-label-md text-secondary">
          {p.type === "RESULTAT_CONCOURS" ? "Voir les résultats" : "Lire la suite"} <Icone nom="flecheDroite" taille={16} /><span className="sr-only"> — {p.titre}</span>
        </Link>
      </div>
    </article>
  );
}

function SectionConcours({ slug, concours }: { slug: string; concours: ConcoursResume[] }) {
  return (
    <Bloc id="concours">
      <TitreSection surtitre="Admissions" titre="Concours d'entrée" icone="concours"
        badge={concours.length > 0 && <span className="bg-succes-fond text-succes px-2.5 py-1 rounded-full text-label-sm">{concours.length} ouvert{concours.length > 1 ? "s" : ""}</span>} />
      {concours.length === 0 ? (
        <p className="text-body-md text-on-surface-variant">Aucun concours n'est ouvert pour le moment. Revenez bientôt ou posez-nous une question.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {concours.map((c) => <CarteConcours key={c.id} slug={slug} concours={c} />)}
        </div>
      )}
    </Bloc>
  );
}

function Filieres({ slug, formations, concours }: { slug: string; formations: FormationVitrine[]; concours: ConcoursResume[] }) {
  const mentions = [...new Set(formations.map((f) => f.mention))];
  return (
    <Bloc id="filieres">
      <TitreSection surtitre="Licence · Master · Doctorat" titre="Filières et parcours (système LMD)" icone="diplome" />
      <div className="flex flex-col gap-6">
        {mentions.map((m) => {
          const parcours = formations.filter((f) => f.mention === m);
          return (
            <section key={m} aria-label={`Mention ${m}`}>
              <h3 className="text-headline-sm text-primary-container">Mention {m}</h3>
              <TexteMultiligne texte={parcours[0]?.mentionDescription} className="text-body-md text-on-surface-variant mt-1" />
              <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-3">
                {parcours.map((p) => {
                  const n = concours.filter((c) => c.parcours === p.parcours).length;
                  return (
                    <li key={p.id}>
                      <Link to={`/u/${slug}/parcours/${p.id}`} className="h-full flex flex-col rounded-xl border border-bordure bg-surface-low hover:border-secondary hover:shadow-flottant overflow-hidden transition-shadow">
                        {p.imageUrl
                          ? <img src={p.imageUrl} alt={p.parcours} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />
                          : <span className="m-4 mb-0 w-11 h-11 rounded-lg bg-primary-container text-white flex items-center justify-center"><Icone nom="diplome" /></span>}
                        <span className="p-4 flex flex-col gap-1 flex-1">
                          <span className="text-label-sm uppercase text-secondary">{p.code}</span>
                          <span className="text-headline-sm text-primary-container">{p.parcours}</span>
                          {p.description && <span className="text-body-md text-on-surface-variant line-clamp-3">{p.description}</span>}
                          <span className="mt-auto pt-3 flex items-center justify-between text-label-md text-on-surface-variant">
                            {n > 0 ? <span className="text-succes">{n} concours ouvert{n > 1 ? "s" : ""}</span> : <span>Voir le parcours</span>}
                            <Icone nom="chevronDroite" taille={18} className="text-outline" />
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Bloc>
  );
}

function Campus({ photos, sigle }: { photos: { src: string; titre: string; etiquette: string; vers: string }[]; sigle: string }) {
  return (
    <Bloc id="campus">
      <TitreSection surtitre="En images" titre={`Vie sur le campus — ${sigle}`} icone="batiment" />
      <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {photos.map((ph) => (
          <li key={ph.src}>
            <Link to={ph.vers} className="block rounded-xl overflow-hidden border border-bordure bg-surface-low hover:shadow-flottant transition-shadow">
              <span className="relative block">
                <img src={ph.src} alt={ph.titre} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />
                <span className="absolute left-2 bottom-2 px-2 py-1 rounded-md bg-primary-container text-white text-label-sm">{ph.etiquette}</span>
              </span>
              <span className="block p-3 text-label-lg text-primary-container">{ph.titre}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Bloc>
  );
}
