import { api, envoyerFichier } from "./client";

// Photos des publications et des parcours : JPEG, PNG ou WebP ≤ 3 Mo, converties en WebP 1200 px par le serveur.
export const TYPES_IMAGE = ["image/jpeg", "image/png", "image/webp"];
export const TAILLE_MAX_IMAGE = 3 * 1024 * 1024;

/** Vérification AVANT l'envoi (évite de consommer du forfait 3G pour un fichier refusé). */
export function verifierImage(f: File): string | null {
  if (!TYPES_IMAGE.includes(f.type)) return "Format refusé : JPEG, PNG ou WebP uniquement.";
  if (f.size > TAILLE_MAX_IMAGE) return `Image trop lourde (${(f.size / 1048576).toFixed(1).replace(".", ",")} Mo) : 3 Mo maximum.`;
  return null;
}

function envoyerImage<T>(chemin: string, f: File, onProgress?: (p: number) => void) {
  const fd = new FormData();
  fd.append("image", f);
  return envoyerFichier<T>(chemin, fd, onProgress);
}

export const envoyerImagePublication = (id: string, f: File, onProgress?: (p: number) => void) =>
  envoyerImage<{ imageUrl: string | null }>(`/communication/publications/${id}/image`, f, onProgress);
export const retirerImagePublication = (id: string) => api.delete<{ imageUrl: null }>(`/communication/publications/${id}/image`);

export const envoyerImageParcours = (id: string, f: File, onProgress?: (p: number) => void) =>
  envoyerImage<{ imageUrl: string | null }>(`/admin/parcours/${id}/image`, f, onProgress);
export const retirerImageParcours = (id: string) => api.delete<{ imageUrl: null }>(`/admin/parcours/${id}/image`);
