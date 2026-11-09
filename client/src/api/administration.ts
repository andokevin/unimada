import { api } from "./client";
import type { ParcoursStructure } from "./scolarite";

// UC03 — mentions (filières) et parcours de l'université (ADMIN_UNIV)
export interface SaisieMention { code: string; nom: string; description?: string }
export interface InfosParcours { nom: string; description: string; debouches: string; conditionsAdmission: string }

export const creerMention = (d: SaisieMention) => api.post<{ id: string }>("/admin/mentions", d);
export const modifierMention = (id: string, d: { nom?: string; description?: string }) => api.patch(`/admin/mentions/${id}`, d);

export const creerParcours = (d: InfosParcours & { mentionId: string; code: string }) => api.post<ParcoursStructure>("/admin/parcours", d);
export const modifierParcours = (id: string, d: Partial<InfosParcours>) => api.patch<ParcoursStructure>(`/admin/parcours/${id}`, d);
export const supprimerParcours = (id: string) => api.delete(`/admin/parcours/${id}`);
