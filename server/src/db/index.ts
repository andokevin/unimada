// Accès à la base + MULTITENANT (isolation des universités).
//
// Niveau 1 (application) : chaque service filtre par universiteId, qui vient du jeton ou du slug, jamais du client.
// Niveau 2 (base, défense en profondeur) : Row-Level Security PostgreSQL. Chaque requête HTTP reçoit sa propre
// connexion sur laquelle on fixe « app.universite_id » (l'université courante) et « app.utilisateur_id »
// (la personne connectée). Les politiques RLS ne laissent voir et écrire que ce que ce contexte autorise.
// Sans contexte, la base ne renvoie rien (« fail closed »).
import { AsyncLocalStorage } from "node:async_hooks";
import pg from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";
import * as schema from "./schema.js";

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 20 });
export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const racine: Db = drizzle(pool, { schema }); // sans contexte : la RLS ne laisse rien passer
const contexte = new AsyncLocalStorage<Db>();

// « db » renvoie toujours la connexion du tenant de la requête en cours (AsyncLocalStorage).
export const db: Db = new Proxy({} as Db, {
  get(_cible, prop) {
    const courant = contexte.getStore() ?? racine;
    const v = Reflect.get(courant, prop);
    return typeof v === "function" ? v.bind(courant) : v;
  },
});

// Tenant = le contexte de sécurité d'une requête : 
// - universiteId: l'universite courante (jeton ou slug), ou null si aucune n'est choisie
// - utilisateurId: la personne connectée, ou null pour un visiteur anonyme
// ou "SYSTEME" pour les rares traitements transverses :
// super-admin, connexion (recherche par email), webhook Papi (authentifié par jeton), verification d'un document.
export type Tenant = {universiteId: string | null, utilisateurId: string | null } | "SYSTEME";

export async function dansTenant<T>(tenant:Tenant, fn: () => Promise<T>): Promise<T> {
  const systeme = tenant === "SYSTEME";
  const client = await pool.connect();
  try {
    await client.query(
      `select set_config('app.universite_id', $1, false),
              set_config('app.utilisateur_id', $2, false),
              set_config('app.systeme', $3, false)`,
      [
        systeme ? "" : tenant.universiteId ?? "",
        systeme ? "" : tenant.utilisateurId ?? "", 
        systeme ? "on" : "off",
      ],
    );
    return await contexte.run(drizzle(client, { schema }), fn);
  } finally {
    // On remet la connexion "à zero" avant de la rendre au pool : aucun contexte (université ou identité)
    // ne doit fuir vers la requête suivante. Si le reste échoue, la connexion est DETRUITE au lizu d'être recyclée.
    let propre = true;
    try {
      await client.query("reset app.universite_id, app.utilisateur_id, reset app.systeme");
    } catch {
      propre = false;
    }
    client.release(!propre); // release(true) = détruire la connexion, release(false) = recycler la connexion
}
}
export * from "./schema.js";
