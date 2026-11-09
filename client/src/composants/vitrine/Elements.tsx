import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { ConcoursResume, EntreeFaq } from "../../api/types";
import { cycle, formaterAr, formaterDate, libelleNiveau } from "../../utils/format";
import { LienBouton } from "../Bouton";
import { Icone, type NomIcone } from "../Icone";

/** Titre de section : surtitre optionnel en petites capitales, titre, élément à droite. */
export function TitreSection({ icone, titre, surtitre, badge, id }: { icone?: NomIcone; titre: string; surtitre?: string; badge?: ReactNode; id?: string }) {
  return (
    <div id={id} className="flex flex-wrap items-end justify-between gap-2 mb-3 scroll-mt-36">
      <div>
        {surtitre && <p className="text-label-sm uppercase text-secondary mb-0.5">{surtitre}</p>}
        <h2 className="flex items-center gap-2 text-headline-md text-primary-container">
          {icone && <Icone nom={icone} taille={22} className="text-secondary" />}
          {titre}
        </h2>
      </div>
      {badge}
    </div>
  );
}

/** Carte blanche du design system (rayon 16 px, filet, ombre légère). */
export function Bloc({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 lg:p-6 scroll-mt-36 ${className}`}>{children}</section>;
}

/** Texte saisi par l'université : les retours à la ligne sont conservés. */
export function TexteMultiligne({ texte, className = "" }: { texte: string | null | undefined; className?: string }) {
  if (!texte?.trim()) return null;
  return <p className={`whitespace-pre-line break-words ${className}`}>{texte}</p>;
}

export function Puce({ icone, children, ton = "neutre" }: { icone?: NomIcone; children: ReactNode; ton?: "neutre" | "succes" | "fort" | "sombre" }) {
  const cls = {
    neutre: "bg-surface-container text-on-primary-fixed",
    succes: "bg-succes-fond text-succes",
    fort: "bg-surface-high text-primary-container",
    sombre: "bg-primary-container text-tertiary-fixe",
  }[ton];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-label-sm ${cls}`}>
      {icone && <Icone nom={icone} taille={14} />}
      {children}
    </span>
  );
}

/** Nombre de jours restants avant une date AAAA-MM-JJ (0 = aujourd'hui). */
export function joursAvant(date: string): number {
  const [a, m, j] = date.split("-").map(Number);
  const cible = new Date(a, m - 1, j).getTime();
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  return Math.round((cible - auj.getTime()) / 86_400_000);
}

export function CarteConcours({ slug, concours }: { slug: string; concours: ConcoursResume }) {
  const c = concours;
  const j = joursAvant(c.dateCloture);
  return (
    <article className="bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 lg:p-5 flex flex-col">
      <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
        <span className="bg-surface-container text-on-primary-fixed text-label-sm px-2 py-1 rounded-full">
          {cycle(c.niveau)} · {libelleNiveau(c.niveau)}
        </span>
        {j >= 0 && <span className="bg-alerte-fond text-alerte text-label-sm px-2 py-1 rounded-full">J-{j} avant clôture</span>}
      </div>
      <h3 className="text-headline-sm text-primary-container mb-1">{c.titre}</h3>
      {(c.parcours || c.description) && (
        <p className="text-body-md text-on-surface-variant mb-3 line-clamp-3">
          {c.parcours && <>Parcours {c.parcours}. </>}
          {c.description}
        </p>
      )}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 bg-surface-low rounded-lg p-3 mb-4">
        <Donnee libelle="Frais de concours" valeur={<span className="text-secondary">{formaterAr(c.fraisConcours)}</span>} />
        <Donnee libelle="Places" valeur={`${c.nbPlaces}`} />
        <Donnee libelle="Clôture" valeur={<span className="text-danger">{formaterDate(c.dateCloture)}</span>} />
        <Donnee libelle="Épreuve" valeur={formaterDate(c.dateEpreuve)} />
      </dl>
      <LienBouton to={`/u/${slug}/concours/${c.id}`} pleineLargeur taille="lg" iconeApres="flecheDroite" className="mt-auto">
        Postuler au concours
      </LienBouton>
    </article>
  );
}

function Donnee({ libelle, valeur }: { libelle: string; valeur: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-label-sm uppercase text-on-surface-variant">{libelle}</dt>
      <dd className="text-label-lg text-primary-container tnum">{valeur}</dd>
    </div>
  );
}

/** Rappel des canaux Mobile Money acceptés. */
export function ModesPaiement({ titre = "Paiement des frais en ligne par Mobile Money :" }: { titre?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1 text-label-sm uppercase text-on-surface-variant">
        <Icone nom="paiement" taille={16} /> {titre}
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="bg-mvola text-black text-label-sm px-2.5 py-1 rounded-full">MVola</span>
        <span className="bg-orange text-white text-label-sm px-2.5 py-1 rounded-full">Orange Money</span>
        <span className="bg-airtel text-white text-label-sm px-2.5 py-1 rounded-full">Airtel Money</span>
      </div>
    </div>
  );
}

/** FAQ en accordéon natif (<details>) : aucun JavaScript, accessible au clavier. */
export function AccordeonFaq({ entrees }: { entrees: EntreeFaq[] }) {
  return (
    <div className="flex flex-col gap-2">
      {entrees.map((q) => (
        <details key={q.id} className="group bg-surface-low border border-bordure rounded-lg">
          <summary className="flex items-center justify-between gap-3 min-h-[48px] px-4 py-3 cursor-pointer list-none text-label-lg text-primary-container [&::-webkit-details-marker]:hidden">
            {q.question}
            <Icone nom="chevronBas" taille={18} className="text-outline transition-transform group-open:rotate-180" />
          </summary>
          <TexteMultiligne texte={q.reponse} className="px-4 pb-4 text-body-md text-on-surface-variant" />
        </details>
      ))}
    </div>
  );
}

export function LienRetour({ vers, children }: { vers: string; children: ReactNode }) {
  return (
    <Link to={vers} className="inline-flex items-center gap-1 min-h-[44px] text-label-md text-secondary mb-1">
      <Icone nom="flecheGauche" taille={16} /> {children}
    </Link>
  );
}

/** Fil d'Ariane (ordinateur et tablette ; sur téléphone, seul le dernier niveau parent est affiché). */
export function FilAriane({ etapes }: { etapes: { libelle: string; vers?: string }[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="text-body-sm text-on-surface-variant">
      <ol className="flex flex-wrap items-center gap-1">
        {etapes.map((e, i) => (
          <li key={e.libelle} className="flex items-center gap-1">
            {i > 0 && <Icone nom="chevronDroite" taille={14} className="text-outline" />}
            {e.vers ? <Link to={e.vers} className="hover:text-secondary min-h-[32px] inline-flex items-center">{e.libelle}</Link>
              : <span aria-current="page" className="text-primary-container font-medium">{e.libelle}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Lien Google Maps vers une adresse (aucune carte embarquée : pages légères en 3G). */
export const lienCarte = (adresse: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`;
