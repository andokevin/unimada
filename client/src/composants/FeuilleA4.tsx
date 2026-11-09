import type { ReactNode } from "react";
import { Bouton } from "./Bouton";
import { LienRetour } from "./vitrine/Elements";

/** Barre d'actions masquée à l'impression (retour + Imprimer). */
export function BarreImpression({ retour = "/espace", libelle = "Imprimer" }: { retour?: string; libelle?: string }) {
  return (
    <div className="no-print flex items-center justify-between gap-2 mb-3">
      <LienRetour vers={retour}>Mon espace</LienRetour>
      <Bouton icone="imprimer" onClick={() => window.print()}>{libelle}</Bouton>
    </div>
  );
}

/** Page officielle au format A4 : en-tête République de Madagascar + université. */
export function FeuilleA4({ universite, sigle, children }: { universite: string; sigle: string; children: ReactNode }) {
  return (
    <article className="feuille-a4 bg-white border border-bordure rounded-lg shadow-carte p-5 sm:p-8 text-slate-900">
      <div className="flex h-1.5 rounded overflow-hidden mb-4" aria-hidden="true">
        <span className="flex-1 bg-[#B91C1C]" /><span className="flex-1 bg-white border-y border-bordure" /><span className="flex-1 bg-[#15803D]" />
      </div>
      <header className="text-center flex flex-col gap-0.5 mb-5">
        <p className="text-label-md uppercase tracking-wider">Repoblikan'i Madagasikara</p>
        <p className="text-label-sm italic text-slate-600">Fitiavana — Tanindrazana — Fandrosoana</p>
        <p className="text-label-md uppercase text-primary mt-2">Ministère de l'Enseignement supérieur et de la Recherche scientifique</p>
        <p className="text-label-lg uppercase">{universite} ({sigle})</p>
        <p className="text-body-sm text-slate-600">Service de la scolarité</p>
      </header>
      {children}
    </article>
  );
}

export function TitreDocument({ titre, sousTitre }: { titre: string; sousTitre?: string }) {
  return (
    <div className="text-center bg-primary-clair border border-primary-fixe rounded-lg py-3 px-2 mb-5">
      <h1 className="text-headline-md text-primary uppercase tracking-wide">{titre}</h1>
      {sousTitre && <p className="text-label-md uppercase tracking-wider text-succes mt-0.5">{sousTitre}</p>}
    </div>
  );
}

/** Champ libellé / valeur d'un document officiel. */
export function ChampOfficiel({ libelle, valeur, large }: { libelle: string; valeur: ReactNode; large?: boolean }) {
  return (
    <div className={`border border-bordure rounded px-3 py-2 ${large ? "sm:col-span-2" : ""}`}>
      <p className="text-label-sm uppercase tracking-wider text-slate-500">{libelle}</p>
      <p className="text-body-lg font-semibold tnum break-words">{valeur || "—"}</p>
    </div>
  );
}
