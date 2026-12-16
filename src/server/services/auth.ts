import { and, count, eq, gt, isNull, lt } from "drizzle-orm";
import {
  generateCode,
  generateSessionToken,
  hashCode,
  hashSessionToken,
  normalizeCode,
  verifyCode,
} from "@/domain/codes";
import type { Db } from "../db/client";
import { characters, loginAttempts, sessions } from "../db/schema";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_WINDOW_MS = 15 * 60 * 1000;

export type LoginResult =
  | { ok: true; token: string; firstLink: boolean; expiresAt: Date }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; retryAfterSeconds: number };

/**
 * Comprueba el código del personaje elegido. Si es correcto crea una sesión y, la primera vez,
 * marca el personaje como vinculado. Un código incorrecto no modifica el estado del personaje.
 *
 * - El bloqueo por intentos fallidos es por personaje + cliente (`clientKey`, hash de la IP):
 *   un tercero no puede dejar a nadie fuera desde su conexión.
 * - Todo ocurre en una transacción con `FOR UPDATE` sobre el personaje: los intentos concurrentes
 *   se serializan (el límite no se puede saltar en paralelo) y un login no puede colarse
 *   entre la lectura del hash y una rotación de código.
 */
export async function login(
  db: Db,
  input: { characterId: string; code: string; pepper: string; now: Date; clientKey?: string },
): Promise<LoginResult> {
  const { characterId, pepper, now } = input;
  const clientKey = input.clientKey ?? "";
  const windowStart = new Date(now.getTime() - LOCK_WINDOW_MS);
  const code = normalizeCode(input.code);

  return db.transaction(async (tx): Promise<LoginResult> => {
    const [row] = await tx.select().from(characters).where(eq(characters.id, characterId)).for("update");
    // Personaje inexistente: no registramos nada, para no llenar la tabla de basura.
    if (!row) return { ok: false, reason: "invalid" };

    // Los intentos fuera de la ventana ya no cuentan: se borran para que la tabla no crezca sin límite.
    await tx
      .delete(loginAttempts)
      .where(and(eq(loginAttempts.characterId, characterId), lt(loginAttempts.attemptedAt, windowStart)));

    const failures = await tx
      .select({ attemptedAt: loginAttempts.attemptedAt })
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.characterId, characterId),
          eq(loginAttempts.clientKey, clientKey),
          eq(loginAttempts.ok, false),
          gt(loginAttempts.attemptedAt, windowStart),
        ),
      )
      .orderBy(loginAttempts.attemptedAt);

    if (failures.length >= MAX_FAILED_ATTEMPTS) {
      const oldest = failures[failures.length - MAX_FAILED_ATTEMPTS].attemptedAt;
      const retryAfterMs = oldest.getTime() + LOCK_WINDOW_MS - now.getTime();
      return { ok: false, reason: "locked", retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
    }

    const valid = !!row.codeHash && !!code && verifyCode(code, row.codeHash, pepper);
    if (!valid) {
      await tx.insert(loginAttempts).values({ characterId, clientKey, attemptedAt: now, ok: false });
      return { ok: false, reason: "invalid" };
    }

    const token = generateSessionToken();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    await tx.insert(sessions).values({ tokenHash: hashSessionToken(token), characterId, createdAt: now, expiresAt });
    await tx.insert(loginAttempts).values({ characterId, clientKey, attemptedAt: now, ok: true });
    const linked = await tx
      .update(characters)
      .set({ linkedAt: now })
      .where(and(eq(characters.id, characterId), isNull(characters.linkedAt)))
      .returning({ id: characters.id });
    return { ok: true, token, firstLink: linked.length > 0, expiresAt };
  });
}

export async function getSessionCharacterId(db: Db, token: string | undefined, now: Date): Promise<string | null> {
  if (!token) return null;
  const [row] = await db
    .select({ characterId: sessions.characterId })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, hashSessionToken(token)), gt(sessions.expiresAt, now)));
  return row?.characterId ?? null;
}

export async function logout(db: Db, token: string | undefined): Promise<void> {
  if (!token) return;
  await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
}

/**
 * Asigna un código nuevo: invalida el anterior y todas las sesiones del personaje.
 * Devuelve el código en claro; solo debe mostrarse una vez.
 */
export async function rotateCode(db: Db, input: { characterId: string; pepper: string; now: Date }): Promise<string> {
  const code = generateCode();
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(characters)
      .set({ codeHash: hashCode(code, input.pepper), codeRotatedAt: input.now })
      .where(eq(characters.id, input.characterId))
      .returning({ id: characters.id });
    if (updated.length === 0) throw new Error(`Personaje desconocido: ${input.characterId}`);
    await tx.delete(sessions).where(eq(sessions.characterId, input.characterId));
    await tx.delete(loginAttempts).where(eq(loginAttempts.characterId, input.characterId));
  });
  return code;
}

export type LinkStatus = { id: string; linked: boolean; hasCode: boolean };

export async function getLinkStatuses(db: Db): Promise<LinkStatus[]> {
  const rows = await db
    .select({ id: characters.id, linkedAt: characters.linkedAt, codeHash: characters.codeHash })
    .from(characters);
  return rows.map((r) => ({ id: r.id, linked: r.linkedAt !== null, hasCode: r.codeHash !== null }));
}

export async function countActiveSessions(db: Db, characterId: string, now: Date): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(sessions)
    .where(and(eq(sessions.characterId, characterId), gt(sessions.expiresAt, now)));
  return row?.n ?? 0;
}
