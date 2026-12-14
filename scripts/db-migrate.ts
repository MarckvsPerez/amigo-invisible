/**
 * Aplica las migraciones en la base de datos de DATABASE_URL (Supabase).
 * En local (sin DATABASE_URL) PGlite se migra solo al arrancar.
 */
import { characterIds } from "../src/content/characters";
import { MIGRATIONS_FOLDER, getDb } from "../src/server/db/client";
import { ensureBaseRows } from "../src/server/services/setup";

async function main() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const client = postgres(url, { prepare: false, max: 1 });
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
    await client.end();
    console.log("Migraciones aplicadas en DATABASE_URL.");
  }
  const db = await getDb(); // en PGlite aplica migraciones al crear
  await ensureBaseRows(db, characterIds);
  console.log(`Filas base listas para ${characterIds.length} personajes.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
