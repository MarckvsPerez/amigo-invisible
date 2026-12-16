import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export const MIGRATIONS_FOLDER = path.join(process.cwd(), "src/server/db/migrations");

/**
 * - Con `DATABASE_URL` (producción / Supabase): driver `postgres`. Las migraciones se aplican con `pnpm db:migrate`.
 * - Sin `DATABASE_URL` (desarrollo / tests): PGlite embebido en `.data/pglite` (o `PGLITE_DIR`),
 *   que se migra automáticamente al arrancar.
 */
async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // prepare: false → compatible con el pooler de Supabase en modo transacción.
    // Timeouts (segundos): en Vercel la función se congela con conexiones abiertas que Supabase
    // cierra mientras tanto; sin ellos, la siguiente consulta espera indefinidamente a un socket muerto.
    const client = postgres(url, {
      prepare: false,
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      query_timeout: 15,
      max_lifetime: 60 * 5,
    });
    return drizzle(client, { schema }) as unknown as Db;
  }

  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data/pglite");
  return createPgliteDb(dataDir);
}

export async function createPgliteDb(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (dataDir) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(path.dirname(dataDir), { recursive: true });
  }
  const client = dataDir ? new PGlite(dataDir) : new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db as unknown as Db;
}

const globalForDb = globalThis as unknown as { __amigoDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.__amigoDb ??= createDb().catch((error) => {
    globalForDb.__amigoDb = undefined;
    throw error;
  });
  return globalForDb.__amigoDb;
}

export { schema };
