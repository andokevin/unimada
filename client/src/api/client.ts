// Client HTTP unique vers /api : ajoute le jeton, transforme les erreurs JSON { code, message } en ErreurApi.
const CLE_JETON = "unimada.jeton";
const BASE = "/api";

export const jeton = {
  lire: (): string | null => {
    try { return localStorage.getItem(CLE_JETON); } catch { return null; }
  },
  ecrire: (valeur: string) => {
    try { localStorage.setItem(CLE_JETON, valeur); } catch { /* stockage indisponible */ }
  },
  effacer: () => {
    try { localStorage.removeItem(CLE_JETON); } catch { /* stockage indisponible */ }
  },
};

/** Émis quand le serveur refuse un jeton (expiré, compte désactivé) : le contexte Auth se déconnecte. */
export const EVENEMENT_SESSION_EXPIREE = "unimada:session-expiree";

export class ErreurApi extends Error {
  constructor(public statut: number, public code: string, message: string) {
    super(message);
    this.name = "ErreurApi";
  }
}

function entetes(extra?: Record<string, string>): Record<string, string> {
  const j = jeton.lire();
  return { ...(j ? { Authorization: `Bearer ${j}` } : {}), ...extra };
}

function signalerSiExpiree(statut: number, avecJeton: boolean) {
  if (statut === 401 && avecJeton) {
    jeton.effacer();
    window.dispatchEvent(new Event(EVENEMENT_SESSION_EXPIREE));
  }
}

async function erreurDepuis(rep: Response): Promise<ErreurApi> {
  let corps: { code?: string; message?: string } = {};
  try { corps = await rep.json(); } catch { /* réponse non JSON */ }
  return new ErreurApi(rep.status, corps.code ?? "ERREUR", corps.message ?? messageParDefaut(rep.status));
}

function messageParDefaut(statut: number) {
  if (statut === 0) return "Connexion impossible. Vérifiez votre réseau et réessayez.";
  if (statut === 404) return "Ressource introuvable";
  if (statut === 429) return "Trop de demandes, réessayez plus tard";
  if (statut >= 500) return "Erreur du serveur, réessayez plus tard";
  return "Une erreur est survenue";
}

async function requete<T>(methode: string, chemin: string, corps?: unknown): Promise<T> {
  const avecJeton = jeton.lire() !== null;
  let rep: Response;
  try {
    rep = await fetch(BASE + chemin, {
      method: methode,
      headers: entetes(corps !== undefined ? { "Content-Type": "application/json" } : undefined),
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    });
  } catch {
    throw new ErreurApi(0, "RESEAU", messageParDefaut(0));
  }
  if (!rep.ok) {
    signalerSiExpiree(rep.status, avecJeton);
    throw await erreurDepuis(rep);
  }
  if (rep.status === 204) return undefined as T;
  const type = rep.headers.get("Content-Type") ?? "";
  return (type.includes("application/json") ? rep.json() : rep.text()) as Promise<T>;
}

export const api = {
  get: <T>(chemin: string) => requete<T>("GET", chemin),
  post: <T>(chemin: string, corps?: unknown) => requete<T>("POST", chemin, corps ?? {}),
  put: <T>(chemin: string, corps: unknown) => requete<T>("PUT", chemin, corps),
  patch: <T>(chemin: string, corps: unknown) => requete<T>("PATCH", chemin, corps),
  delete: <T>(chemin: string) => requete<T>("DELETE", chemin),
};

/** Construit une chaîne de requête en ignorant les valeurs vides. */
export function qs(params: Record<string, string | number | undefined | null>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Récupère un fichier protégé (avec le jeton) sous forme de Blob. */
export async function recupererBlob(chemin: string): Promise<{ blob: Blob; nom: string | null }> {
  const avecJeton = jeton.lire() !== null;
  let rep: Response;
  try {
    rep = await fetch(BASE + chemin, { headers: entetes() });
  } catch {
    throw new ErreurApi(0, "RESEAU", messageParDefaut(0));
  }
  if (!rep.ok) {
    signalerSiExpiree(rep.status, avecJeton);
    throw await erreurDepuis(rep);
  }
  const dispo = rep.headers.get("Content-Disposition") ?? "";
  const m = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(dispo);
  const nom = m ? decodeURIComponent(m[1] ?? m[2]) : null;
  return { blob: await rep.blob(), nom };
}

/** Exports Excel/CSV : fetch → blob → lien de téléchargement temporaire. */
export async function telecharger(chemin: string, nomParDefaut = "export"): Promise<void> {
  const { blob, nom } = await recupererBlob(chemin);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom ?? nomParDefaut;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Upload multipart avec progression (XMLHttpRequest, car fetch ne donne pas la progression d'envoi). */
export function envoyerFichier<T>(chemin: string, donnees: FormData, onProgress?: (pourcentage: number) => void): Promise<T> {
  return new Promise((resoudre, rejeter) => {
    const xhr = new XMLHttpRequest();
    const avecJeton = jeton.lire() !== null;
    xhr.open("POST", BASE + chemin);
    for (const [k, v] of Object.entries(entetes())) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => rejeter(new ErreurApi(0, "RESEAU", messageParDefaut(0)));
    xhr.onload = () => {
      let corps: { code?: string; message?: string } | null = null;
      try { corps = JSON.parse(xhr.responseText); } catch { /* non JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) return resoudre(corps as T);
      signalerSiExpiree(xhr.status, avecJeton);
      rejeter(new ErreurApi(xhr.status, corps?.code ?? "ERREUR", corps?.message ?? messageParDefaut(xhr.status)));
    };
    xhr.send(donnees);
  });
}

export function messageErreur(e: unknown): string {
  if (e instanceof ErreurApi || e instanceof Error) return e.message;
  return "Une erreur est survenue";
}
