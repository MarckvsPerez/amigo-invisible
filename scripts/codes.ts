/**
 * Genera códigos personales y guarda solo su hash.
 *
 *   pnpm codes                 → genera código para quien aún no tenga (no toca los existentes)
 *   pnpm codes --id javi       → regenera el de un personaje (invalida el anterior y sus sesiones)
 *   pnpm codes --all --force   → regenera TODOS
 *
 * Usa la misma base de datos y el mismo CODE_PEPPER que la web (variables de entorno o .env.local).
 */
import { characterIds, getCharacter } from "../src/content/characters";
import { formatCode } from "../src/domain/codes";
import { getDb } from "../src/server/db/client";
import { getCodePepper } from "../src/server/env";
import { getLinkStatuses, rotateCode } from "../src/server/services/auth";
import { ensureBaseRows } from "../src/server/services/setup";

async function main() {
  const args = process.argv.slice(2);
  const idIndex = args.indexOf("--id");
  const onlyId = idIndex >= 0 ? args[idIndex + 1] : undefined;
  const all = args.includes("--all");
  const force = args.includes("--force");

  if (all && !force) {
    console.error("--all regenera todos los códigos y cierra todas las sesiones. Añade --force para confirmarlo.");
    process.exit(1);
  }
  if (onlyId && !getCharacter(onlyId)) {
    console.error(`No existe el personaje "${onlyId}". Ids: ${characterIds.join(", ")}`);
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) {
    console.warn("⚠ Sin DATABASE_URL: se usa la base de datos local (PGlite en .data/pglite).\n");
  }
  if (!process.env.CODE_PEPPER) {
    console.warn("⚠ Sin CODE_PEPPER: se usa el pepper de desarrollo. NO envíes estos códigos a nadie.\n");
  }

  const db = await getDb();
  await ensureBaseRows(db, characterIds);
  const statuses = new Map((await getLinkStatuses(db)).map((s) => [s.id, s]));

  const targets = onlyId ? [onlyId] : all ? characterIds : characterIds.filter((id) => !statuses.get(id)?.hasCode);
  if (targets.length === 0) {
    console.log("Todos los personajes ya tienen código. Usa --id <id> para regenerar uno.");
    process.exit(0);
  }

  const pepper = getCodePepper();
  const now = new Date();
  console.log("Códigos (cópialos ahora: no se pueden recuperar)\n");
  for (const id of targets) {
    const code = await rotateCode(db, { characterId: id, pepper, now });
    const c = getCharacter(id)!;
    console.log(`${c.name.padEnd(14)} ${formatCode(code)}`);
  }
  console.log("\nEnvía cada código por privado a su dueño.");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
