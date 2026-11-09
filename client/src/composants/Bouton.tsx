import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { Icone, type NomIcone } from "./Icone";

export type Variante = "primaire" | "institutionnel" | "secondaire" | "succes" | "danger" | "fantome" | "clair";

interface OptionsStyle {
  variante?: Variante;
  taille?: "md" | "lg" | "sm";
  pleineLargeur?: boolean;
}

// DESIGN.md : principal = bleu royal (secondary) ; institutionnel = bleu nuit (primary-container) ;
// contour = bordure grise et texte bleu nuit ; clair = sur fond sombre (bandeaux).
const VARIANTES: Record<Variante, string> = {
  primaire: "bg-secondary text-white hover:bg-secondary-fonce shadow-carte",
  institutionnel: "bg-primary-container text-white hover:bg-primary shadow-carte",
  secondaire: "bg-surface-lowest text-primary-container border-[1.5px] border-outline-variant hover:bg-surface-low",
  succes: "bg-succes text-white hover:bg-tertiary-container shadow-carte",
  danger: "bg-danger-fond text-danger border border-danger hover:bg-danger-bord",
  fantome: "text-secondary hover:bg-surface-low",
  clair: "bg-surface-lowest text-primary-container hover:bg-surface-low",
};

const TAILLES = { sm: "min-h-[36px] px-3 text-label-md", md: "min-h-[44px] px-4 text-label-lg", lg: "min-h-[48px] px-5 text-label-lg" };

/** Classes d'un bouton du design system (cibles tactiles ≥ 44px, rayon 8px). */
export function classesBouton({ variante = "primaire", taille = "md", pleineLargeur }: OptionsStyle = {}) {
  return [
    "inline-flex items-center justify-center gap-2 rounded-lg font-titre font-semibold transition-colors select-none",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    VARIANTES[variante],
    TAILLES[taille],
    pleineLargeur ? "w-full" : "",
  ].join(" ");
}

interface PropsBouton extends ButtonHTMLAttributes<HTMLButtonElement>, OptionsStyle {
  chargement?: boolean;
  icone?: NomIcone;
  iconeApres?: NomIcone;
  children: ReactNode;
}

export function Bouton({ variante, taille, pleineLargeur, chargement, icone, iconeApres, children, className = "", disabled, type = "button", ...reste }: PropsBouton) {
  return (
    <button
      type={type}
      disabled={disabled || chargement}
      aria-busy={chargement || undefined}
      className={`${classesBouton({ variante, taille, pleineLargeur })} ${className}`}
      {...reste}
    >
      {chargement ? <Spinner /> : icone && <Icone nom={icone} taille={18} />}
      <span>{children}</span>
      {iconeApres && !chargement && <Icone nom={iconeApres} taille={18} />}
    </button>
  );
}

/** Lien interne présenté comme un bouton. */
export function LienBouton({ variante, taille, pleineLargeur, icone, iconeApres, children, className = "", ...reste }: LinkProps & OptionsStyle & { icone?: NomIcone; iconeApres?: NomIcone }) {
  return (
    <Link className={`${classesBouton({ variante, taille, pleineLargeur })} ${className}`} {...reste}>
      {icone && <Icone nom={icone} taille={18} />}
      <span>{children}</span>
      {iconeApres && <Icone nom={iconeApres} taille={18} />}
    </Link>
  );
}

export function Spinner({ taille = 18 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" className="animate-spin shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
