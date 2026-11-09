import { useEffect, useState, type ReactNode } from "react";
import { messageErreur } from "../api/client";
import { Alerte } from "./Alerte";
import { Bouton, type Variante } from "./Bouton";
import { ZoneTexte } from "./Champ";
import { Icone } from "./Icone";

interface PropsModale {
  titre: string;
  onFermer: () => void;
  children: ReactNode;
  pied?: ReactNode;
  large?: boolean;
}

/** Fenêtre modale : tiroir en bas sur mobile, centrée sur écran large. Fond uni sans flou (design system). */
export function Modale({ titre, onFermer, children, pied, large }: PropsModale) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", echap);
    const ancien = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", echap); document.body.style.overflow = ancien; };
  }, [onFermer]);

  return (
    <div className="fixed inset-0 z-50 bg-primary/50 flex items-end sm:items-center justify-center sm:p-4" onClick={onFermer}>
      <div role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.stopPropagation()}
        className={`w-full ${large ? "sm:max-w-3xl" : "sm:max-w-lg"} bg-surface-lowest rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col`}>
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-bordure">
          <h2 className="text-headline-sm truncate">{titre}</h2>
          <button onClick={onFermer} className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full hover:bg-surface-low" aria-label="Fermer">
            <Icone nom="fermer" />
          </button>
        </header>
        <div className="p-4 overflow-y-auto flex-1">{children}</div>
        {pied && <footer className="px-4 py-3 border-t border-bordure flex flex-col-reverse sm:flex-row sm:justify-end gap-2">{pied}</footer>}
      </div>
    </div>
  );
}

interface PropsConfirmation {
  titre: string;
  message: ReactNode;
  libelle: string;
  variante?: Variante;
  /** Demande un motif obligatoire (refus, rejet). */
  motif?: { label: string };
  onConfirmer: (motif?: string) => Promise<unknown>;
  onFermer: () => void;
}

/** Confirmation d'une action, avec motif obligatoire si demandé. Affiche l'erreur du serveur sans fermer. */
export function Confirmation({ titre, message, libelle, variante = "primaire", motif, onConfirmer, onFermer }: PropsConfirmation) {
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function confirmer() {
    if (motif && !texte.trim()) return setErreur("Le motif est obligatoire.");
    setEnvoi(true);
    setErreur(null);
    try {
      await onConfirmer(motif ? texte.trim() : undefined);
      onFermer();
    } catch (e) {
      setErreur(messageErreur(e));
      setEnvoi(false);
    }
  }

  return (
    <Modale titre={titre} onFermer={onFermer} pied={<>
      <Bouton variante="secondaire" onClick={onFermer}>Annuler</Bouton>
      <Bouton variante={variante} onClick={confirmer} chargement={envoi}>{libelle}</Bouton>
    </>}>
      <div className="flex flex-col gap-3 text-body-md">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <div>{message}</div>
        {motif && <ZoneTexte label={motif.label} required rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} autoFocus />}
      </div>
    </Modale>
  );
}
