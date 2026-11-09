import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { useVitrine } from "../../api/public";
import type { FormationVitrine, Publication, UniversitePublique } from "../../api/types";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { FormulaireQuestion } from "../../composants/vitrine/FormulaireQuestion";
import {
  AccordeonFaq, Bloc, CarteConcours, ModesPaiement, Puce, TexteMultiligne, TitreSection,
} from "../../composants/vitrine/Elements";
import { formaterDate, libelleTypePublication, urlExterne } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC06 — Consulter la vitrine publique
export default function PageVitrine() {
  const { slug = "" } = useParams();
  const { data, isPending, error, refetch } = useVitrine(slug);
  const { hash } = useLocation();

  // Liens d'ancrage (#concours, #faq…) : défilement une fois les données affichées.
  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [data, hash]);

  if (isPending) return <Chargement />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Cette université est introuvable ou n'est plus active." />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const { universite: u, concours, formations, publications, faq } = data;
  const epinglees = publications.filter((p) => p.epinglee);
  const autres = publications.filter((p) => !p.epinglee);

  return (
    <div className="flex flex-col gap-4">
      <EnTeteUniversite u={u} />
      {epinglees.map((p) => <CartePublication key={p.id} slug={slug} p={p} miseEnAvant />)}

      <section className="flex flex-col gap-2">
        <TitreSection
          id="concours"
          icone="concours"
          titre="Concours ouverts"
          badge={concours.length > 0 && (
            <span className="bg-succes-fond text-succes px-2 py-0.5 rounded-full text-label-sm font-bold">
              {concours.length} {concours.length > 1 ? "sessions actives" : "session active"}
            </span>
          )}
        />
        {concours.length === 0 ? (
          <Bloc><p className="text-body-md text-on-surface-variant">Aucun concours n'est ouvert pour le moment. Revenez bientôt ou posez-nous une question.</p></Bloc>
        ) : (
          <>
            {concours.map((c) => <CarteConcours key={c.id} slug={slug} concours={c} />)}
            <ModesPaiement />
          </>
        )}
      </section>

      {formations.length > 0 && (
        <Bloc>
          <TitreSection id="formations" icone="diplome" titre="Formations & parcours" />
          <Formations slug={slug} formations={formations} />
        </Bloc>
      )}

      <Historique u={u} />

      {autres.length > 0 && (
        <section className="flex flex-col gap-2">
          <TitreSection id="actualites" icone="annonce" titre="Actualités" />
          {autres.map((p) => <CartePublication key={p.id} slug={slug} p={p} />)}
        </section>
      )}

      {faq.length > 0 && (
        <Bloc>
          <TitreSection id="faq" icone="aide" titre="Foire aux questions" />
          <AccordeonFaq entrees={faq} />
        </Bloc>
      )}

      <Bloc>
        <TitreSection id="question" icone="question" titre="Poser une question" />
        <p className="text-body-sm text-on-surface-variant mb-3">Le service de l'université vous répondra par email.</p>
        <FormulaireQuestion slug={slug} />
      </Bloc>

      {(u.emailContact || u.telephoneContact) && (
        <Bloc className="flex flex-col gap-1 text-body-md">
          <p className="text-label-lg">Contact</p>
          {u.emailContact && <a href={`mailto:${u.emailContact}`} className="text-primary min-h-[44px] inline-flex items-center gap-2"><Icone nom="email" taille={18} />{u.emailContact}</a>}
          {u.telephoneContact && <a href={`tel:${u.telephoneContact.replace(/\s/g, "")}`} className="text-primary min-h-[44px] inline-flex items-center gap-2 tnum"><Icone nom="telephone" taille={18} />{u.telephoneContact}</a>}
        </Bloc>
      )}
    </div>
  );
}

function EnTeteUniversite({ u }: { u: UniversitePublique }) {
  return (
    <Bloc>
      <div className="flex items-start gap-3 mb-2">
        {u.logoUrl ? (
          <img src={u.logoUrl} alt="" loading="lazy" className="w-14 h-14 rounded-lg object-contain bg-white border border-bordure shrink-0" />
        ) : (
          <div className="w-14 h-14 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <span className="text-white font-bold tracking-wider text-lg">{u.sigle.slice(0, 4)}</span>
          </div>
        )}
        <div className="min-w-0">
          <span className="text-label-sm text-primary font-bold uppercase tracking-wider">
            {u.type === "PUBLIQUE" ? "Établissement public" : "Établissement privé"}
          </span>
          <h1 className="text-headline-md font-bold leading-tight text-on-surface">{u.nom}</h1>
        </div>
      </div>
      <TexteMultiligne texte={u.presentation} className="text-body-sm text-on-surface-variant mb-3" />
      <div className="flex flex-wrap gap-1.5">
        {u.adresse && <Puce icone="lieu">{u.adresse}</Puce>}
        {u.anneeFondation && <Puce icone="calendrier" ton="fort">Fondée en {u.anneeFondation}</Puce>}
        <Puce icone="succes" ton="succes">Paiement Mobile Money</Puce>
      </div>
    </Bloc>
  );
}

function Historique({ u }: { u: UniversitePublique }) {
  if (!u.historique?.trim() && !u.anneeFondation && !u.adresse && !u.siteWeb) return null;
  return (
    <Bloc>
      <TitreSection id="historique" icone="batiment" titre="Historique" />
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-surface-low rounded-lg p-3 mb-3">
        {u.anneeFondation && (
          <div><dt className="text-label-sm text-on-surface-variant">Année de fondation</dt><dd className="text-label-lg tnum">{u.anneeFondation}</dd></div>
        )}
        {u.adresse && (
          <div><dt className="text-label-sm text-on-surface-variant">Adresse</dt><dd className="text-label-lg">{u.adresse}</dd></div>
        )}
        {u.siteWeb && (
          <div className="min-w-0">
            <dt className="text-label-sm text-on-surface-variant">Site web</dt>
            <dd><a href={urlExterne(u.siteWeb)} target="_blank" rel="noopener noreferrer" className="text-label-lg text-primary underline break-all">{u.siteWeb}</a></dd>
          </div>
        )}
      </dl>
      <TexteMultiligne texte={u.historique} className="text-body-md text-on-surface-variant" />
    </Bloc>
  );
}

function Formations({ slug, formations }: { slug: string; formations: FormationVitrine[] }) {
  const mentions = [...new Set(formations.map((f) => f.mention))];
  return (
    <div className="flex flex-col gap-4">
      {mentions.map((m) => {
        const parcours = formations.filter((f) => f.mention === m);
        return (
          <div key={m}>
            <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">Mention</p>
            <h3 className="text-headline-sm text-primary mb-1">{m}</h3>
            <TexteMultiligne texte={parcours[0]?.mentionDescription} className="text-body-sm text-on-surface-variant mb-2" />
            <ul className="flex flex-col gap-2">
              {parcours.map((p) => (
                <li key={p.id}>
                  <Link to={`/u/${slug}/parcours/${p.id}`} className="block rounded-lg bg-surface-low hover:bg-surface-container overflow-hidden">
                    {p.imageUrl && (
                      <img src={p.imageUrl} alt={p.parcours} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />
                    )}
                    <span className="flex items-start gap-3 p-3 min-h-[44px]">
                      <span className="w-10 h-10 rounded-full bg-white border border-bordure text-primary text-label-sm font-bold flex items-center justify-center shrink-0">
                        {p.code.slice(0, 4)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-label-lg text-on-surface">{p.parcours}</span>
                        {p.description && <span className="block text-body-sm text-on-surface-variant line-clamp-2">{p.description}</span>}
                      </span>
                      <Icone nom="flecheDroite" taille={18} className="text-slate-400 self-center" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function CartePublication({ slug, p, miseEnAvant }: { slug: string; p: Publication; miseEnAvant?: boolean }) {
  return (
    <Bloc>
      {p.imageUrl && (
        <img src={p.imageUrl} alt={p.titre} loading="lazy" width={1200} height={600}
          className="-mx-4 -mt-4 mb-3 w-[calc(100%+2rem)] max-w-none aspect-[2/1] object-cover rounded-t-xl bg-surface-low" />
      )}
      <div className="flex flex-wrap items-center gap-2 mb-1">
        {miseEnAvant ? (
          <span className="bg-alerte-fond text-alerte px-2 py-0.5 rounded text-label-sm font-bold uppercase tracking-wider inline-flex items-center gap-1">
            <Icone nom="epingle" taille={12} /> Important
          </span>
        ) : null}
        <span className="text-label-sm font-semibold text-primary">{libelleTypePublication(p.type)}</span>
        <span className="text-label-sm text-on-surface-variant">{formaterDate(p.publieeLe ?? p.creeLe)}</span>
      </div>
      <h3 className="text-headline-sm text-on-surface mb-1">{p.titre}</h3>
      <p className="text-body-md text-on-surface-variant line-clamp-3 whitespace-pre-line mb-2">{p.contenu}</p>
      <Link to={`/u/${slug}/publications/${p.id}`} className="inline-flex items-center gap-1 min-h-[44px] text-label-lg text-primary">
        {p.type === "RESULTAT_CONCOURS" ? "Voir les résultats" : "Lire la suite"} <Icone nom="flecheDroite" taille={16} />
      </Link>
    </Bloc>
  );
}
