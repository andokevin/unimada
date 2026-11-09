import type { ReactNode } from "react";
import { EtatVide } from "./Chargement";

export interface Colonne<T> {
  cle: string;
  titre: ReactNode;
  rendu: (ligne: T) => ReactNode;
  alignement?: "gauche" | "droite" | "centre";
  /** Masquée dans la vue en cartes (mobile). */
  masquerMobile?: boolean;
}

interface Props<T> {
  colonnes: Colonne<T>[];
  lignes: T[];
  cleLigne: (ligne: T) => string;
  vide?: string;
  /** Mise en évidence d'une ligne (ex. paiement en anomalie). */
  classeLigne?: (ligne: T) => string;
  onClicLigne?: (ligne: T) => void;
}

const ALIGN = { gauche: "text-left", droite: "text-right", centre: "text-center" };

/** Tableau sur écran large ; cartes empilées sur mobile (< 768px), comme le prévoit le design system. */
export function Tableau<T>({ colonnes, lignes, cleLigne, vide = "Aucun élément", classeLigne, onClicLigne }: Props<T>) {
  if (lignes.length === 0) return <EtatVide titre={vide} />;
  return (
    <>
      {/* Ordinateur : tableau dense, en-tête collant (la zone défile, les titres restent visibles) */}
      <div className="hidden md:block overflow-auto max-h-[calc(100vh-15rem)]">
        <table className="w-full text-body-md border-separate border-spacing-0">
          <thead>
            <tr>
              {colonnes.map((c) => (
                <th key={c.cle} scope="col"
                  className={`sticky top-0 z-10 bg-surface-low border-b border-bordure px-4 py-2.5 text-label-sm text-on-surface-variant uppercase whitespace-nowrap ${ALIGN[c.alignement ?? "gauche"]}`}>
                  {c.titre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr
                key={cleLigne(l)}
                onClick={onClicLigne ? () => onClicLigne(l) : undefined}
                onKeyDown={onClicLigne ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClicLigne(l); } } : undefined}
                tabIndex={onClicLigne ? 0 : undefined}
                className={`group ${onClicLigne ? "cursor-pointer hover:bg-surface-low focus-visible:bg-surface-low" : "hover:bg-surface/60"} ${classeLigne?.(l) ?? ""}`}
              >
                {colonnes.map((c) => (
                  <td key={c.cle} className={`px-4 py-2.5 align-middle border-b border-bordure group-last:border-0 ${ALIGN[c.alignement ?? "gauche"]}`}>{c.rendu(l)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden divide-y divide-bordure">
        {lignes.map((l) => (
          <li
            key={cleLigne(l)}
            onClick={onClicLigne ? () => onClicLigne(l) : undefined}
            className={`p-4 flex flex-col gap-1.5 ${onClicLigne ? "cursor-pointer active:bg-surface-low" : ""} ${classeLigne?.(l) ?? ""}`}
          >
            {colonnes.filter((c) => !c.masquerMobile).map((c) => (
              <div key={c.cle} className="flex items-start justify-between gap-3">
                <span className="text-label-md text-on-surface-variant shrink-0">{c.titre}</span>
                <span className="text-body-md text-right min-w-0 break-words">{c.rendu(l)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}
