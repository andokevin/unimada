// Accès à la base + MULTITENANT (isolation des universités).
//
// Niveau 1 (application) : chaque service filtre par universiteId, qui vient du jeton ou du slug, jamais du client.
// Niveau 2 (base, défense en profondeur) : Row-Level Security PostgreSQL. Chaque requête HTTP reçoit sa propre
// connexion sur laquelle on fixe « app.universite_id » ; les politiques RLS ne laissent alors voir et écrire
// QUE les lignes de cette université. Sans contexte, la base ne renvoie rien (« fail closed »).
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

// Tenant = l'id d'une université, ou "SYSTEME" pour les rares traitements transverses :
// super-admin, connexion (recherche par email), webhook Papi (authentifié par jeton secret), vérification d'un document.
export type Tenant = string | "SYSTEME";

export async function dansTenant<T>(tenant: Tenant, fn: () => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("select set_config('app.universite_id', $1, false), set_config('app.systeme', $2, false)", [
      tenant === "SYSTEME" ? "" : tenant, tenant === "SYSTEME" ? "on" : "off",
    ]);
    return await contexte.run(drizzle(client, { schema }), fn);
  } finally {
    // On remet la connexion « à zéro » avant de la rendre au pool : aucun contexte ne fuit vers la requête suivante
    await client.query("reset app.universite_id; reset app.systeme").catch(() => undefined);
    client.release();
  }
}

export * from "./schema.js";
