import type { ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";

interface Props {
  titre?: ReactNode;
  icone?: NomIcone;
  /** Zone à droite du titre (bouton, badge…). */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Supprime le padding du corps (ex. pour un tableau pleine largeur). */
  sansPadding?: boolean;
}

/** Carte : fond blanc, filet 1px, rayon 16px, micro-ombre (DESIGN.md, niveau 1). */
export function Carte({ titre, icone, actions, children, className = "", sansPadding }: Props) {
  return (
    <section className={`bg-surface-lowest border border-bordure rounded-xl shadow-carte overflow-hidden ${className}`}>
      {(titre || actions) && (
        <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          {titre && (
            <h2 className="flex items-center gap-2 text-headline-sm text-on-surface min-w-0">
              {icone && <Icone nom={icone} className="text-secondary" />}
              <span className="truncate">{titre}</span>
            </h2>
          )}
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>
      )}
      <div className={sansPadding ? "" : titre || actions ? "px-4 pb-4" : "p-4"}>{children}</div>
    </section>
  );
}

/** Ligne clé / valeur des récapitulatifs (reçus, dossiers). */
export function LigneInfo({ libelle, valeur, className = "" }: { libelle: ReactNode; valeur: ReactNode; className?: string }) {
  return (
    <div className={`flex items-start justify-between gap-4 py-2 border-b border-bordure last:border-0 ${className}`}>
      <span className="text-body-sm text-on-surface-variant">{libelle}</span>
      <span className="text-label-lg text-on-surface text-right tnum">{valeur}</span>
    </div>
  );
}
