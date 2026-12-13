import { and, count, eq, inArray, isNotNull } from "drizzle-orm";
import { drawAssignments, type Rng } from "@/domain/draw";
import type { Db } from "../db/client";
import { assignments, characters, eventState } from "../db/schema";

export type EventStatus = {
  drawStatus: "pending" | "done";
  drawnAt: Date | null;
  deliveryStartedAt: Date | null;
};

export async function getEventStatus(db: Db): Promise<EventStatus> {
  const [row] = await db.select().from(eventState).where(eq(eventState.id, 1));
  return {
    drawStatus: row?.drawStatus ?? "pending",
    drawnAt: row?.drawnAt ?? null,
    deliveryStartedAt: row?.deliveryStartedAt ?? null,
  };
}

export type RunDrawResult =
  | { ok: true; count: number }
  | { ok: false; error: "ALREADY_DONE" | "TOO_FEW" | "NO_SOLUTION" | "UNKNOWN_ID" | "DUPLICATE_ID" }
  | { ok: false; error: "NOT_ALL_LINKED"; missing: string[] };

class AbortDraw extends Error {
  constructor(readonly result: RunDrawResult) {
    super("draw aborted");
  }
}

/**
 * Genera y guarda el sorteo de forma atómica. Solo una ejecución puede pasar el estado de
 * `pending` a `done`; las concurrentes o repetidas devuelven ALREADY_DONE sin tocar nada.
 * La autorización (solo admin) se comprueba en la capa que llama.
 */
export async function runDraw(
  db: Db,
  input: { characterIds: readonly string[]; exclusions: ReadonlyArray<readonly [string, string]>; rng: Rng; now: Date },
): Promise<RunDrawResult> {
  try {
    return await db.transaction(async (tx) => {
      const claimed = await tx
        .update(eventState)
        .set({ drawStatus: "done", drawnAt: input.now })
        .where(and(eq(eventState.id, 1), eq(eventState.drawStatus, "pending")))
        .returning({ id: eventState.id });
      if (claimed.length === 0) throw new AbortDraw({ ok: false, error: "ALREADY_DONE" });

      const ids = [...input.characterIds];
      const linkedRows = ids.length
        ? await tx
            .select({ id: characters.id })
            .from(characters)
            .where(and(inArray(characters.id, ids), isNotNull(characters.linkedAt)))
        : [];
      const linked = new Set(linkedRows.map((r) => r.id));
      const missing = ids.filter((id) => !linked.has(id));
      if (missing.length > 0) throw new AbortDraw({ ok: false, error: "NOT_ALL_LINKED", missing });

      const result = drawAssignments(ids, input.exclusions, input.rng);
      if (!result.ok) throw new AbortDraw(result);

      await tx.insert(assignments).values(result.assignments);
      return { ok: true as const, count: result.assignments.length };
    });
  } catch (error) {
    if (error instanceof AbortDraw) return error.result;
    throw error;
  }
}

export type MyAssignment = { receiverId: string; revealedAt: Date | null };

/** Única lectura de asignaciones para participantes: siempre filtrada por quien regala. */
export async function getMyAssignment(db: Db, giverId: string): Promise<MyAssignment | null> {
  const [row] = await db
    .select({ receiverId: assignments.receiverId, revealedAt: assignments.revealedAt })
    .from(assignments)
    .where(eq(assignments.giverId, giverId));
  return row ?? null;
}

/** Marca la revelación (solo la primera vez) y devuelve la asignación propia. */
export async function revealMyAssignment(db: Db, giverId: string, now: Date): Promise<MyAssignment | null> {
  const current = await getMyAssignment(db, giverId);
  if (!current) return null;
  if (current.revealedAt) return current;
  await db
    .update(assignments)
    .set({ revealedAt: now })
    .where(eq(assignments.giverId, giverId));
  return { ...current, revealedAt: now };
}

/** Estadísticas sin pares: lo único que ve el admin. */
export async function getRevealProgress(db: Db): Promise<{ total: number; revealed: number }> {
  const [total] = await db.select({ n: count() }).from(assignments);
  const [revealed] = await db.select({ n: count() }).from(assignments).where(isNotNull(assignments.revealedAt));
  return { total: total?.n ?? 0, revealed: revealed?.n ?? 0 };
}

export async function startDelivery(db: Db, now: Date): Promise<void> {
  await db.update(eventState).set({ deliveryStartedAt: now }).where(eq(eventState.id, 1));
}
