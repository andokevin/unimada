import { useEffect, useRef, useState } from "react";
import { messageErreur } from "../api/client";
import { verifierImage } from "../api/images";
import { Bouton } from "./Bouton";
import { Icone } from "./Icone";

interface Props {
  /** Image déjà enregistrée (URL), affichée tant qu'aucun nouveau fichier n'est choisi. */
  imageActuelle?: string | null;
  /**
   * Mode immédiat (objet déjà enregistré) : le fichier part dès qu'il est choisi.
   * Sans `envoyer`, mode différé (formulaire de création) : le fichier est confié au parent via `onFichier`.
   */
  envoyer?: (f: File, onProgress: (p: number) => void) => Promise<unknown>;
  retirer?: () => Promise<unknown>;
  onFichier?: (f: File | null) => void;
  /** Progression d'un envoi piloté par le parent (mode différé). */
  progression?: number | null;
  label?: string;
}

// « Ajouter une photo » : aperçu immédiat, vérification du type et de la taille AVANT l'envoi,
// barre de progression, boutons Remplacer / Retirer.
export function ChampPhoto({ imageActuelle, envoyer, retirer, onFichier, progression: progressionParent, label = "Photo" }: Props) {
  const entree = useRef<HTMLInputElement>(null);
  const [apercu, setApercu] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [progression, setProgression] = useState<number | null>(null);
  const [retrait, setRetrait] = useState(false);

  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu); }, [apercu]);

  async function choisir(f: File | undefined) {
    if (entree.current) entree.current.value = "";
    if (!f) return;
    const refus = verifierImage(f);
    setErreur(refus);
    if (refus) return;
    setApercu(URL.createObjectURL(f));
    if (!envoyer) return onFichier?.(f);
    setProgression(0);
    try {
      await envoyer(f, setProgression);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setProgression(null);
      setApercu(null); // l'image enregistrée (imageActuelle) prend le relais
    }
  }

  async function enlever() {
    setErreur(null);
    if (apercu || !envoyer) {
      setApercu(null);
      onFichier?.(null);
      return;
    }
    if (!retirer) return;
    setRetrait(true);
    try { await retirer(); } catch (e) { setErreur(messageErreur(e)); } finally { setRetrait(false); }
  }

  const src = apercu ?? imageActuelle ?? null;
  const p = progression ?? progressionParent ?? null;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-label-md text-on-surface-variant">{label} <span className="font-normal text-on-surface-variant">(JPEG, PNG ou WebP, 3 Mo max.)</span></span>
      {src ? (
        <img src={src} alt="Aperçu de la photo" width={600} height={300} className="w-full max-w-md aspect-[2/1] object-cover rounded-lg border border-bordure bg-surface-low" />
      ) : (
        <button type="button" onClick={() => entree.current?.click()}
          className="w-full max-w-md aspect-[2/1] rounded-lg border-2 border-dashed border-outline-variant bg-surface-low flex flex-col items-center justify-center gap-1 text-secondary hover:bg-surface-container">
          <Icone nom="televerser" taille={24} />
          <span className="text-label-lg">Ajouter une photo</span>
          <span className="text-body-sm text-on-surface-variant">Redimensionnée automatiquement pour la 3G</span>
        </button>
      )}
      {p !== null && (
        <div className="flex items-center gap-2 max-w-md" aria-live="polite">
          <div className="flex-1 h-2 bg-surface-highest rounded-full overflow-hidden" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-primary-container transition-all" style={{ width: `${p}%` }} />
          </div>
          <span className="text-label-md tnum w-10 text-right">{p}%</span>
        </div>
      )}
      {erreur && <p role="alert" className="text-body-sm text-danger">{erreur}</p>}
      {src && p === null && (
        <div className="flex gap-2">
          <Bouton taille="sm" variante="secondaire" icone="televerser" onClick={() => entree.current?.click()}>Remplacer</Bouton>
          <Bouton taille="sm" variante="danger" icone="fermer" chargement={retrait} onClick={enlever}>Retirer</Bouton>
        </div>
      )}
      <input ref={entree} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => choisir(e.target.files?.[0])} />
    </div>
  );
}
