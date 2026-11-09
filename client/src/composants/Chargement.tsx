import type { ReactNode } from "react";
import { Alerte } from "./Alerte";
import { Bouton, Spinner } from "./Bouton";
import { Icone, type NomIcone } from "./Icone";
import { messageErreur } from "../api/client";

export function Chargement({ texte = "Chargement…", pleinePage }: { texte?: string; pleinePage?: boolean }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 text-on-surface-variant ${pleinePage ? "min-h-[60vh]" : "py-10"}`}>
      <Spinner taille={22} />
      <span className="text-body-md">{texte}</span>
    </div>
  );
}

/** Erreur de chargement avec bouton « Réessayer » (utile en 3G instable). */
export function ErreurChargement({ erreur, reessayer }: { erreur: unknown; reessayer?: () => void }) {
  return (
    <Alerte
      type="erreur"
      titre="Impossible de charger les données"
      action={reessayer && <Bouton variante="secondaire" taille="sm" onClick={reessayer}>Réessayer</Bouton>}
    >
      {messageErreur(erreur)}
    </Alerte>
  );
}

export function EtatVide({ icone = "document", titre, children }: { icone?: NomIcone; titre: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-10 px-4 text-on-surface-variant">
      <span className="w-12 h-12 rounded-full bg-surface-low flex items-center justify-center text-secondary">
        <Icone nom={icone} taille={22} />
      </span>
      <p className="text-label-lg text-primary-container">{titre}</p>
      {children && <div className="text-body-sm max-w-sm">{children}</div>}
    </div>
  );
}
