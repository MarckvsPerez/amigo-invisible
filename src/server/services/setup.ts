import type { Db } from "../db/client";
import { characters, eventState } from "../db/schema";

/** Crea las filas que falten para los personajes estáticos y la fila única de estado. Idempotente. */
export async function ensureBaseRows(db: Db, characterIds: readonly string[]): Promise<void> {
  if (characterIds.length > 0) {
    await db
      .insert(characters)
      .values(characterIds.map((id) => ({ id })))
      .onConflictDoNothing();
  }
  await db.insert(eventState).values({ id: 1 }).onConflictDoNothing();
}
