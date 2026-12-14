/**
 * Prepara una base de datos PGlite limpia para e2e y deja los códigos en e2e/.data/codes.json.
 * Se ejecuta antes de arrancar el servidor (PGlite no admite dos procesos a la vez).
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { characterIds } from "../src/content/characters";
import { createPgliteDb } from "../src/server/db/client";
import { getCodePepper } from "../src/server/env";
import { rotateCode } from "../src/server/services/auth";
import { ensureBaseRows } from "../src/server/services/setup";

async function main() {
  const dir = process.env.PGLITE_DIR;
  if (!dir || !dir.includes(`${path.sep}e2e${path.sep}`)) throw new Error("PGLITE_DIR debe apuntar a e2e/.data");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(path.dirname(dir), { recursive: true });

  const db = await createPgliteDb(dir);
  await ensureBaseRows(db, characterIds);
  const codes: Record<string, string> = {};
  for (const id of characterIds) {
    codes[id] = await rotateCode(db, { characterId: id, pepper: getCodePepper(), now: new Date() });
  }
  writeFileSync(path.join(path.dirname(dir), "codes.json"), JSON.stringify(codes, null, 2));
  console.log(`e2e: ${characterIds.length} códigos generados`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
