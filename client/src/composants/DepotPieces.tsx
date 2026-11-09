import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../api/client";
import {
  CLE_MES_PIECES, deposerPiece, formaterTaille, LIBELLES_PIECES, ouvrirFichier, useMesPieces, verifierFichier,
} from "../api/pieces";
import type { CibleDossier, PieceJustificative, TypePiece } from "../api/types";
import { BadgeStatut } from "./BadgeStatut";
import { Bouton } from "./Bouton";
import { Chargement, ErreurChargement } from "./Chargement";
import { Icone } from "./Icone";

interface Props {
  cible: CibleDossier;
  /** Pièces attendues pour ce dossier (PIECES_CANDIDATURE ou PIECES_INSCRIPTION). */
  types: TypePiece[];
  /** false quand le dossier a déjà été examiné : affichage seul. */
  modifiable?: boolean;
}

// UC21 — une ligne par pièce attendue : statut, motif de refus, choisir / remplacer avec barre de progression.
export function DepotPieces({ cible, types, modifiable = true }: Props) {
  const { data, isPending, error, refetch } = useMesPieces();
  if (isPending) return <Chargement texte="Chargement des pièces…" />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const idDossier = "candidatureId" in cible ? cible.candidatureId : cible.inscriptionId;
  const duDossier = data.filter((p) => ("candidatureId" in cible ? p.candidatureId : p.inscriptionId) === idDossier);
  const pieceDe = (t: TypePiece) => duDossier.find((p) => p.type === t);
  const deposees = types.filter((t) => pieceDe(t) && pieceDe(t)!.statut !== "REFUSEE").length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-body-sm text-on-surface-variant">PDF, JPG ou PNG · 5 Mo maximum par fichier</p>
        <span className={`text-label-md tnum whitespace-nowrap ${deposees === types.length ? "text-succes" : "text-alerte"}`}>
          {deposees}/{types.length} pièces
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {types.map((t) => (
          <LignePiece key={t} type={t} piece={pieceDe(t)} cible={cible} modifiable={modifiable} />
        ))}
      </ul>
    </div>
  );
}

function LignePiece({ type, piece, cible, modifiable }: { type: TypePiece; piece?: PieceJustificative; cible: CibleDossier; modifiable: boolean }) {
  const client = useQueryClient();
  const entree = useRef<HTMLInputElement>(null);
  const [progression, setProgression] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  async function choisir(fichier: File | undefined) {
    if (entree.current) entree.current.value = ""; // permet de rechoisir le même fichier
    if (!fichier) return;
    const refus = verifierFichier(fichier);
    setErreur(refus);
    if (refus) return;
    setProgression(0);
    try {
      await deposerPiece(cible, type, fichier, setProgression);
      await client.invalidateQueries({ queryKey: CLE_MES_PIECES });
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setProgression(null);
    }
  }

  async function voir() {
    if (!piece) return;
    try { await ouvrirFichier(`/moi/pieces/${piece.id}/fichier`); } catch (e) { setErreur(messageErreur(e)); }
  }

  const envoi = progression !== null;
  const remplacable = modifiable && piece?.statut !== "VALIDEE";
  const bordure = !piece ? "border-danger-bord" : piece.statut === "REFUSEE" ? "border-danger" : piece.statut === "VALIDEE" ? "border-succes-bord" : "border-bordure";

  return (
    <li className={`bg-surface-lowest rounded-lg border ${bordure} p-3 flex flex-col gap-2`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <Icone nom="document" className="text-secondary mt-0.5" />
          <div className="min-w-0">
            <p className="text-label-lg text-on-surface">{LIBELLES_PIECES[type]} <span className="text-danger">*</span></p>
            {piece && (
              <button type="button" onClick={voir} className="text-body-sm text-secondary underline truncate max-w-full text-left">
                {piece.nomFichier} · {formaterTaille(piece.taille)}
              </button>
            )}
          </div>
        </div>
        <BadgeStatut statut={piece?.statut ?? "MANQUANTE"} />
      </div>

      {piece?.statut === "REFUSEE" && (
        <p className="text-body-sm text-danger bg-danger-fond rounded p-2">
          <strong>Motif du refus :</strong> {piece.motifRefus || "non précisé"}. Déposez un nouveau fichier.
        </p>
      )}
      {erreur && <p role="alert" className="text-body-sm text-danger">{erreur}</p>}

      {envoi && (
        <div className="flex items-center gap-2" aria-live="polite">
          <div className="flex-1 h-2 bg-surface-highest rounded-full overflow-hidden" role="progressbar" aria-valuenow={progression} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-secondary transition-all" style={{ width: `${progression}%` }} />
          </div>
          <span className="text-label-md tnum w-10 text-right">{progression}%</span>
        </div>
      )}

      {remplacable && !envoi && (
        <>
          <input
            ref={entree}
            type="file"
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => choisir(e.target.files?.[0])}
          />
          <Bouton
            variante={piece && piece.statut !== "REFUSEE" ? "secondaire" : "primaire"}
            taille="md"
            icone="televerser"
            pleineLargeur
            onClick={() => entree.current?.click()}
          >
            {piece ? "Remplacer le fichier" : "Choisir un fichier"}
          </Bouton>
        </>
      )}
    </li>
  );
}
