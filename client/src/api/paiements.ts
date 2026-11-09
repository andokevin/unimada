import { api } from "./client";
import type { EtatPaiement } from "./types";

// UC08 — suivi du paiement après le retour de Papi.
export const DELAI_MAX_MS = 60_000;
export const INTERVALLE_MS = 2_000;

/** Signale le retour du navigateur (à n'appeler qu'UNE fois par paiement). */
export const signalerRetour = (id: string) => api.post<void>(`/paiements/${id}/retour`);

export const lireEtatPaiement = (id: string) => api.get<EtatPaiement>(`/paiements/${id}`);

/** Le retour n'est signalé qu'une seule fois, même après rechargement de la page ou double rendu. */
const dejaSignales = new Set<string>();
export async function signalerRetourUneFois(id: string) {
  const cle = `unimada.retour.${id}`;
  let stocke = false;
  try { stocke = sessionStorage.getItem(cle) === "1"; } catch { /* stockage indisponible */ }
  if (dejaSignales.has(id) || stocke) return;
  dejaSignales.add(id);
  try { sessionStorage.setItem(cle, "1"); } catch { /* rien */ }
  try {
    await signalerRetour(id);
  } catch {
    // Sans conséquence : la confirmation vient uniquement de la notification Papi (webhook), pas de ce signal.
  }
}
