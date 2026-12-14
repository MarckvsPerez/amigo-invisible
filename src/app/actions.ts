"use server";

import { refresh } from "next/cache";
import { characterIds, getCharacter } from "@/content/characters";
import { event } from "@/content/event";
import { cryptoRng, formatCode } from "@/domain/codes";
import { isDeliveryOpen } from "@/domain/time";
import { getCodePepper, serverNow } from "@/server/env";
import { login, logout, rotateCode } from "@/server/services/auth";
import { revealMyAssignment, runDraw, startDelivery } from "@/server/services/draw";
import {
  clearSessionCookie,
  getAppDb,
  getClientKey,
  getViewer,
  readSessionToken,
  setSessionCookie,
} from "@/server/session";

export type LoginState = { status: "idle" } | { status: "error"; message: string } | { status: "ok" };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const characterId = String(formData.get("characterId") ?? "");
  const code = String(formData.get("code") ?? "");
  if (!getCharacter(characterId)) return { status: "error", message: "Ese participante no existe." };
  if (!code.trim()) return { status: "error", message: "Escribe tu código." };

  const db = await getAppDb();
  const result = await login(db, {
    characterId,
    code,
    pepper: getCodePepper(),
    now: serverNow(),
    clientKey: await getClientKey(),
  });

  if (!result.ok) {
    if (result.reason === "locked") {
      const minutes = Math.ceil(result.retryAfterSeconds / 60);
      return {
        status: "error",
        message: `Demasiados intentos. Vuelve a probar en ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`,
      };
    }
    return { status: "error", message: "Código incorrecto para este participante." };
  }

  await setSessionCookie(result.token, result.expiresAt);
  refresh();
  return { status: "ok" };
}

export async function logoutAction(): Promise<void> {
  const db = await getAppDb();
  await logout(db, await readSessionToken());
  await clearSessionCookie();
  refresh();
}

export type RevealResult = { ok: true; receiverId: string } | { ok: false; message: string };

/** Devuelve SOLO la asignación de quien tiene la sesión. */
export async function revealAction(): Promise<RevealResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, message: "Inicia sesión para descubrir a quién regalas." };
  const db = await getAppDb();
  const mine = await revealMyAssignment(db, viewer.characterId, serverNow());
  if (!mine) return { ok: false, message: "El sorteo todavía no se ha hecho." };
  return { ok: true, receiverId: mine.receiverId };
}

export type AdminState = { status: "idle" } | { status: "error"; message: string } | { status: "ok"; message: string };

const DRAW_ERRORS: Record<string, string> = {
  ALREADY_DONE: "El sorteo ya está hecho. No se puede repetir.",
  TOO_FEW: "Hacen falta al menos dos participantes.",
  NO_SOLUTION: "Con esas exclusiones no hay ningún sorteo posible. Revisa `event.exclusions`.",
  UNKNOWN_ID: "Hay una exclusión con un id que no existe. Revisa `event.exclusions`.",
  DUPLICATE_ID: "Hay ids repetidos en `characters.ts`.",
};

export async function drawAction(_prev: AdminState): Promise<AdminState> {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return { status: "error", message: "Solo el administrador puede lanzar el sorteo." };

  const db = await getAppDb();
  const result = await runDraw(db, {
    characterIds,
    exclusions: event.exclusions,
    rng: cryptoRng,
    now: serverNow(),
  });
  refresh();
  if (result.ok) return { status: "ok", message: `¡Sorteo hecho! ${result.count} asignaciones guardadas.` };
  if (result.error === "NOT_ALL_LINKED") {
    const names = result.missing.map((id) => getCharacter(id)?.name ?? id).join(", ");
    return { status: "error", message: `Faltan por vincularse: ${names}.` };
  }
  return { status: "error", message: DRAW_ERRORS[result.error] ?? "No se pudo hacer el sorteo." };
}

export type RotateState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "ok"; characterId: string; code: string };

export async function rotateCodeAction(_prev: RotateState, formData: FormData): Promise<RotateState> {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return { status: "error", message: "Solo el administrador puede cambiar códigos." };
  const characterId = String(formData.get("characterId") ?? "");
  if (!getCharacter(characterId)) return { status: "error", message: "Ese participante no existe." };

  const db = await getAppDb();
  const pepper = getCodePepper();
  const code = await rotateCode(db, { characterId, pepper, now: serverNow() });
  if (characterId === viewer.characterId) {
    // Al rotar su propio código caen todas sus sesiones, también esta: abrimos una nueva aquí
    // para que no pierda el panel ni el código recién generado.
    const relogin = await login(db, { characterId, code, pepper, now: serverNow() });
    if (relogin.ok) await setSessionCookie(relogin.token, relogin.expiresAt);
  }
  refresh();
  return { status: "ok", characterId, code: formatCode(code) };
}

export type DeliveryResult = { ok: true } | { ok: false; message: string };

export async function startDeliveryAction(): Promise<DeliveryResult> {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return { ok: false, message: "Solo el administrador puede dar la señal." };
  const now = serverNow();
  if (!isDeliveryOpen(new Date(event.deliveryAt), now, event.timeZone)) {
    return { ok: false, message: "Todavía no es el día de la entrega." };
  }
  const db = await getAppDb();
  await startDelivery(db, now);
  return { ok: true };
}
