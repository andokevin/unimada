import { useQuery } from "@tanstack/react-query";
import { api, envoyerFichier, recupererBlob } from "./client";
import type { CibleDossier, PieceJustificative, TypePiece } from "./types";

// UC21 — pièces justificatives (RG26, RG27)
export const PIECES_CANDIDATURE: TypePiece[] = ["ACTE_NAISSANCE", "CIN", "RELEVE_NOTES_BAC", "DIPLOME_BAC"];
export const PIECES_INSCRIPTION: TypePiece[] = ["PHOTO_IDENTITE", "FICHE_INSCRIPTION_SIGNEE"];

export const LIBELLES_PIECES: Record<TypePiece, string> = {
  ACTE_NAISSANCE: "Acte de naissance",
  CIN: "Carte d'identité nationale (CIN)",
  RELEVE_NOTES_BAC: "Relevé de notes du bac",
  DIPLOME_BAC: "Diplôme ou attestation du bac",
  PHOTO_IDENTITE: "Photo d'identité",
  FICHE_INSCRIPTION_SIGNEE: "Fiche d'inscription signée",
};

export const TAILLE_MAX = 5 * 1024 * 1024;
const TYPES_MIME = ["application/pdf", "image/jpeg", "image/png"];
const EXTENSIONS = /\.(pdf|jpe?g|png)$/i;

/** Vérification AVANT envoi (évite de consommer du forfait 3G pour un fichier refusé). */
export function verifierFichier(f: File): string | null {
  if (!TYPES_MIME.includes(f.type) && !EXTENSIONS.test(f.name)) return "Format refusé : PDF, JPG ou PNG uniquement.";
  if (f.size > TAILLE_MAX) return `Fichier trop gros (${formaterTaille(f.size)}) : 5 Mo maximum.`;
  if (f.size === 0) return "Ce fichier est vide.";
  return null;
}

export function formaterTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

export const CLE_MES_PIECES = ["moi", "pieces"] as const;

export const useMesPieces = (actif = true) =>
  useQuery({ queryKey: CLE_MES_PIECES, queryFn: () => api.get<PieceJustificative[]>("/moi/pieces"), enabled: actif });

export function deposerPiece(cible: CibleDossier, type: TypePiece, fichier: File, onProgress?: (p: number) => void) {
  const fd = new FormData();
  fd.append("type", type);
  if ("candidatureId" in cible) fd.append("candidatureId", cible.candidatureId);
  else fd.append("inscriptionId", cible.inscriptionId);
  fd.append("fichier", fichier); // le fichier en dernier : multer lit les champs texte avant
  return envoyerFichier<PieceJustificative>("/moi/pieces", fd, onProgress);
}

/** Ouvre un fichier protégé dans un nouvel onglet (fetch avec jeton → blob). */
export async function ouvrirFichier(chemin: string) {
  const onglet = window.open("", "_blank"); // ouvert tout de suite, sinon bloqué par le navigateur
  try {
    const { blob } = await recupererBlob(chemin);
    const url = URL.createObjectURL(blob);
    if (onglet) onglet.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    onglet?.close();
    throw e;
  }
}
