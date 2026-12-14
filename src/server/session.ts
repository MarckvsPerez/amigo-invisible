import "server-only";
import { io } from "next/cache";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { characterIds, isAdminCharacter } from "@/content/characters";
import { getDb, type Db } from "./db/client";
import { serverNow } from "./env";
import { getSessionCharacterId } from "./services/auth";
import { ensureBaseRows } from "./services/setup";

export const SESSION_COOKIE = "amigo_session";

const globalForSetup = globalThis as unknown as { __amigoSetup?: Promise<void> };

/** Base de datos con las filas base garantizadas (una vez por proceso). */
export async function getAppDb(): Promise<Db> {
  // Con Cache Components, la E/S (BD, reloj) debe declararse para no colarse en el shell estático.
  await io();
  const db = await getDb();
  globalForSetup.__amigoSetup ??= ensureBaseRows(db, characterIds).catch((error) => {
    globalForSetup.__amigoSetup = undefined;
    throw error;
  });
  await globalForSetup.__amigoSetup;
  return db;
}

export type Viewer = { characterId: string; isAdmin: boolean };

/** Personaje de la sesión actual, validado contra la base de datos. */
export async function getViewer(): Promise<Viewer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  await io(); // quien llama suele leer la hora después
  if (!token) return null;
  const db = await getAppDb();
  const characterId = await getSessionCharacterId(db, token, serverNow());
  if (!characterId || !characterIds.includes(characterId)) return null;
  return { characterId, isAdmin: isAdminCharacter(characterId) };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function readSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Identificador del cliente para el límite de intentos: hash de la IP (no se guarda la IP).
 * En Vercel, `x-forwarded-for` lo pone la plataforma; su primer valor es la IP del cliente.
 */
export async function getClientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`login:${ip}`).digest("hex").slice(0, 32);
}
