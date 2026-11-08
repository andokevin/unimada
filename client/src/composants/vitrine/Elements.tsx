import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { ConcoursResume, EntreeFaq } from "../../api/types";
import { cycle, formaterAr, formaterDate, libelleNiveau } from "../../utils/format";
import { LienBouton } from "../Bouton";
import { Icone, type NomIcone } from "../Icone";

/** Titre de section de la vitrine (icône primaire + titre + pastille optionnelle). */
export function TitreSection({ icone, titre, badge, id }: { icone: NomIcone; titre: string; badge?: ReactNode; id?: string }) {
  return (
    <div id={id} className="flex items-center justify-between gap-2 mb-2 scroll-mt-20">
      <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
        <Icone nom={icone} taille={22} className="text-primary" />
        {titre}
      </h2>
      {badge}
    </div>
  );
}

/** Bloc blanc arrondi des maquettes (rounded-xl, micro-ombre). */
export function Bloc({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`bg-white rounded-xl border border-bordure shadow-carte p-4 ${className}`}>{children}</section>;
}

/** Texte saisi par l'université : les retours à la ligne sont conservés. */
export function TexteMultiligne({ texte, className = "" }: { texte: string | null | undefined; className?: string }) {
  if (!texte?.trim()) return null;
  return <p className={`whitespace-pre-line break-words ${className}`}>{texte}</p>;
}

export function Puce({ icone, children, ton = "neutre" }: { icone?: NomIcone; children: ReactNode; ton?: "neutre" | "succes" | "fort" }) {
  const cls = { neutre: "bg-surface-container text-on-surface-variant", succes: "bg-succes-fond text-succes", fort: "bg-surface-high text-on-surface" }[ton];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-label-sm ${cls}`}>
      {icone && <Icone nom={icone} taille={14} />}
      {children}
    </span>
  );
}

export function CarteConcours({ slug, concours }: { slug: string; concours: ConcoursResume }) {
  const c = concours;
  return (
    <article className="bg-white rounded-xl border border-bordure shadow-carte p-4 flex flex-col">
      <div className="flex justify-between items-start gap-2 mb-1">
        <span className="bg-surface-container text-primary text-label-sm font-bold px-2 py-0.5 rounded">
          {cycle(c.niveau)} · {libelleNiveau(c.niveau)}
        </span>
        <span className="text-label-md font-bold text-primary tnum whitespace-nowrap">{formaterAr(c.fraisConcours)}</span>
      </div>
      <h3 className="text-headline-sm text-on-surface mb-1">{c.titre}</h3>
      {(c.parcours || c.description) && (
        <p className="text-body-sm text-on-surface-variant mb-3 line-clamp-3">
          {c.parcours && <>Parcours {c.parcours}. </>}
          {c.description}
        </p>
      )}
      <dl className="grid grid-cols-2 gap-2 bg-surface-low p-2 rounded-lg mb-3">
        <div>
          <dt className="text-label-sm text-on-surface-variant">Capacité</dt>
          <dd className="text-label-lg font-bold tnum">{c.nbPlaces} places</dd>
        </div>
        <div>
          <dt className="text-label-sm text-on-surface-variant">Date de clôture</dt>
          <dd className="text-label-lg font-bold text-danger">{formaterDate(c.dateCloture)}</dd>
        </div>
        <div>
          <dt className="text-label-sm text-on-surface-variant">Épreuve</dt>
          <dd className="text-label-lg">{formaterDate(c.dateEpreuve)}</dd>
        </div>
        <div>
          <dt className="text-label-sm text-on-surface-variant">Année</dt>
          <dd className="text-label-lg tnum">{c.anneeUniversitaire}</dd>
        </div>
      </dl>
      <LienBouton to={`/u/${slug}/concours/${c.id}`} pleineLargeur iconeApres="flecheDroite">
        S'inscrire au concours
      </LienBouton>
    </article>
  );
}

/** Rappel des canaux Mobile Money acceptés. */
export function ModesPaiement() {
  return (
    <div className="bg-surface-low rounded-xl p-2 flex flex-col gap-1.5">
      <span className="flex items-center gap-1 text-label-sm text-on-surface-variant">
        <Icone nom="paiement" taille={16} /> Paiement des frais en ligne par Mobile Money :
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="bg-mvola text-black text-label-sm font-bold px-2 py-0.5 rounded">MVola</span>
        <span className="bg-orange text-white text-label-sm font-bold px-2 py-0.5 rounded">Orange Money</span>
        <span className="bg-airtel text-white text-label-sm font-bold px-2 py-0.5 rounded">Airtel Money</span>
      </div>
    </div>
  );
}

/** FAQ en accordéon natif (<details>) : aucun JavaScript, accessible au clavier. */
export function AccordeonFaq({ entrees }: { entrees: EntreeFaq[] }) {
  return (
    <div className="flex flex-col gap-2">
      {entrees.map((q) => (
        <details key={q.id} className="group bg-surface-low rounded-lg">
          <summary className="flex items-center justify-between gap-3 min-h-[44px] px-3 py-2.5 cursor-pointer list-none text-label-lg text-on-surface [&::-webkit-details-marker]:hidden">
            {q.question}
            <Icone nom="chevronBas" taille={18} className="text-slate-500 transition-transform group-open:rotate-180" />
          </summary>
          <TexteMultiligne texte={q.reponse} className="px-3 pb-3 text-body-md text-on-surface-variant" />
        </details>
      ))}
    </div>
  );
}

export function LienRetour({ vers, children }: { vers: string; children: ReactNode }) {
  return (
    <Link to={vers} className="inline-flex items-center gap-1 min-h-[44px] text-label-lg text-primary mb-1">
      <Icone nom="flecheGauche" taille={16} /> {children}
    </Link>
  );
}
