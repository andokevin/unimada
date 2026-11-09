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

/** Document au format A4 délivré par l'université via UniMada (en-tête neutre : établissement + service). */
export function FeuilleA4({ universite, sigle, children }: { universite: string; sigle: string; children: ReactNode }) {
  return (
    <article className="feuille-a4 bg-surface-lowest border border-bordure rounded-xl shadow-carte p-5 sm:p-8 text-on-surface">
      <header className="flex items-center justify-between gap-4 pb-4 mb-5 border-b-2 border-primary-container">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-12 h-12 rounded-lg bg-primary-container text-white font-titre font-extrabold flex items-center justify-center shrink-0">{sigle.slice(0, 4)}</span>
          <div className="min-w-0">
            <p className="text-label-lg uppercase text-primary-container">{universite}</p>
            <p className="text-body-sm text-on-surface-variant">Service de la scolarité</p>
          </div>
        </div>
        <p className="text-body-sm text-on-surface-variant text-right shrink-0">Délivré via UniMada<br />vérifiable en ligne</p>
      </header>
      {children}
    </article>
  );
}

export function TitreDocument({ titre, sousTitre }: { titre: string; sousTitre?: string }) {
  return (
    <div className="text-center bg-surface-low border border-primary-fixe rounded-lg py-3 px-2 mb-5">
      <h1 className="text-headline-md text-primary-container uppercase tracking-wide">{titre}</h1>
      {sousTitre && <p className="text-label-md uppercase tracking-wider text-succes mt-0.5">{sousTitre}</p>}
    </div>
  );
}

/** Champ libellé / valeur d'un document officiel. */
export function ChampOfficiel({ libelle, valeur, large }: { libelle: string; valeur: ReactNode; large?: boolean }) {
  return (
    <div className={`border border-bordure rounded px-3 py-2 ${large ? "sm:col-span-2" : ""}`}>
      <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{libelle}</p>
      <p className="text-body-lg font-semibold tnum break-words">{valeur || "—"}</p>
    </div>
  );
}
