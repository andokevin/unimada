import type { ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";

/** Panneau sombre des écrans partagés (connexion, vérification) : trame SVG légère, aucune image. */
export function PanneauVisuel({ surtitre, titre, texte, points, children, className = "" }: {
  surtitre: string; titre: string; texte: string; points: { icone: NomIcone; titre: string; texte: string }[];
  children?: ReactNode; className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-primary-container text-white ${className}`}>
      <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" aria-hidden="true">
        <defs>
          <pattern id="trame-panneau" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.75" />
            <circle cx="24" cy="24" r="1.5" fill="currentColor" opacity="0.4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#trame-panneau)" />
      </svg>
      <div className="relative h-full flex flex-col gap-8 p-8 xl:p-12">
        {children}
        <div className="flex flex-col gap-3 max-w-lg">
          <span className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-white/10 text-label-sm uppercase text-surface-high">
            <span className="w-2 h-2 rounded-full bg-tertiary-fixe" aria-hidden="true" /> {surtitre}
          </span>
          <h2 className="text-display-mobile xl:text-display text-white">{titre}</h2>
          <p className="text-body-lg text-surface-highest">{texte}</p>
        </div>
        <ul className="flex flex-col gap-3 max-w-lg">
          {points.map((p) => (
            <li key={p.titre} className="flex items-start gap-3 bg-white/10 rounded-lg p-3">
              <span className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0 text-tertiary-fixe"><Icone nom={p.icone} /></span>
              <span>
                <span className="block font-titre text-headline-sm text-white">{p.titre}</span>
                <span className="block text-body-sm text-surface-high">{p.texte}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-auto text-body-sm text-primary-fixe-dim">© {new Date().getFullYear()} UniMada · Plateforme des concours et inscriptions universitaires</p>
      </div>
    </div>
  );
}
