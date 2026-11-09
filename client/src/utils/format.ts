// Mise en forme française : montants en Ariary, dates AAAA-MM-JJ, niveaux.

/** 30000 → « 30 000 Ar » (espace insécable fine, chiffres tabulaires côté CSS). */
export function formaterAr(montant: number | null | undefined): string {
  if (montant === null || montant === undefined) return "—";
  // L'espace fine insécable (U+202F) du format français est absente du sous-ensemble latin de Plus Jakarta Sans :
  // on utilise l'espace insécable classique (U+00A0), présente dans toutes les polices.
  return `${montant.toLocaleString("fr-FR").replace(/ /g, " ")} Ar`;
}

/** « 2026-12-03 » → « 3 décembre 2026 », sans décalage de fuseau. Accepte aussi un horodatage ISO. */
export function formaterDate(valeur: string | null | undefined, court = false): string {
  if (!valeur) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(valeur);
  if (Number.isNaN(d.getTime())) return valeur;
  return d.toLocaleDateString("fr-FR", court ? { day: "2-digit", month: "2-digit", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" });
}

export function formaterDateHeure(valeur: string | null | undefined): string {
  if (!valeur) return "—";
  const d = new Date(valeur);
  if (Number.isNaN(d.getTime())) return valeur;
  return d.toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const NIVEAUX: Record<string, string> = { L1: "Licence 1", L2: "Licence 2", L3: "Licence 3", M1: "Master 1", M2: "Master 2" };

export function libelleNiveau(niveau: string | null | undefined): string {
  return niveau ? NIVEAUX[niveau] ?? niveau : "—";
}

/** L1-L3 → Premier cycle ; M1-M2 → Second cycle (étiquette des cartes de concours). */
export function cycle(niveau: string): string {
  return niveau.startsWith("M") ? "Second cycle" : "Premier cycle";
}

const TYPES_PUBLICATION: Record<string, string> = {
  ACTUALITE: "Actualité",
  EVENEMENT: "Événement",
  ANNONCE: "Annonce",
  RESULTAT_CONCOURS: "Résultats",
};

export function libelleTypePublication(type: string): string {
  return TYPES_PUBLICATION[type] ?? type;
}

/** Ajoute https:// si l'adresse du site web n'a pas de protocole. */
export function urlExterne(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}
