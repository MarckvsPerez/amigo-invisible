import { beforeEach, describe, expect, it } from "vitest";
import { count, eq } from "drizzle-orm";
import { createPgliteDb, type Db } from "@/server/db/client";
import { assignments, characters, loginAttempts } from "@/server/db/schema";
import { ensureBaseRows } from "@/server/services/setup";
import {
  LOCK_WINDOW_MS,
  MAX_FAILED_ATTEMPTS,
  countActiveSessions,
  getLinkStatuses,
  getSessionCharacterId,
  login,
  logout,
  rotateCode,
} from "@/server/services/auth";
import { getEventStatus, getMyAssignment, getRevealProgress, revealMyAssignment, runDraw } from "@/server/services/draw";
import { cryptoRng } from "@/domain/codes";

const PEPPER = "test-pepper";
const IDS = ["ana", "bea", "carl", "dani"];
const t0 = new Date("2026-12-01T10:00:00Z");
const at = (ms: number) => new Date(t0.getTime() + ms);

let db: Db;
let codes: Record<string, string>;

async function issueCodes() {
  codes = {};
  for (const id of IDS) codes[id] = await rotateCode(db, { characterId: id, pepper: PEPPER, now: t0 });
}

async function loginAll() {
  for (const id of IDS) {
    const r = await login(db, { characterId: id, code: codes[id], pepper: PEPPER, now: t0 });
    expect(r.ok).toBe(true);
  }
}

const drawInput = () => ({ characterIds: IDS, exclusions: [] as [string, string][], rng: cryptoRng, now: t0 });

beforeEach(async () => {
  db = await createPgliteDb(); // en memoria, migrado
  await ensureBaseRows(db, IDS);
  await issueCodes();
});

describe("login", () => {
  it("accepts the right code, creates a session and links on first access", async () => {
    const result = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    expect(result).toMatchObject({ ok: true, firstLink: true });
    if (!result.ok) return;
    expect(await getSessionCharacterId(db, result.token, t0)).toBe("ana");
    const statuses = await getLinkStatuses(db);
    expect(statuses.find((s) => s.id === "ana")?.linked).toBe(true);
    expect(statuses.find((s) => s.id === "bea")?.linked).toBe(false);
  });

  it("accepts the formatted code with dashes and lowercase", async () => {
    const pretty = codes.ana.toLowerCase().match(/.{4}/g)!.join("-");
    expect((await login(db, { characterId: "ana", code: pretty, pepper: PEPPER, now: t0 })).ok).toBe(true);
  });

  it("rejects a wrong code or another character's code without changing state", async () => {
    expect(await login(db, { characterId: "ana", code: "0000-0000-0000-0000", pepper: PEPPER, now: t0 })).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await login(db, { characterId: "ana", code: codes.bea, pepper: PEPPER, now: t0 })).toEqual({
      ok: false,
      reason: "invalid",
    });
    const statuses = await getLinkStatuses(db);
    expect(statuses.every((s) => !s.linked)).toBe(true);
    expect(await countActiveSessions(db, "ana", t0)).toBe(0);
  });

  it("rejects unknown characters", async () => {
    expect(await login(db, { characterId: "nobody", code: codes.ana, pepper: PEPPER, now: t0 })).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("reuses the same code on another device; second login is not a first link", async () => {
    const phone = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    const laptop = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: at(1000) });
    expect(phone.ok && laptop.ok).toBe(true);
    if (!phone.ok || !laptop.ok) return;
    expect(laptop.firstLink).toBe(false);
    expect(phone.token).not.toBe(laptop.token);
    expect(await getSessionCharacterId(db, phone.token, at(2000))).toBe("ana");
    expect(await getSessionCharacterId(db, laptop.token, at(2000))).toBe("ana");
  });

  it("logout ends that session only and keeps the character linked", async () => {
    const a = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    const b = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    if (!a.ok || !b.ok) throw new Error("login failed");
    await logout(db, a.token);
    expect(await getSessionCharacterId(db, a.token, t0)).toBeNull();
    expect(await getSessionCharacterId(db, b.token, t0)).toBe("ana");
    expect((await getLinkStatuses(db)).find((s) => s.id === "ana")?.linked).toBe(true);
  });

  it("expires sessions after their TTL", async () => {
    const r = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    if (!r.ok) throw new Error("login failed");
    expect(await getSessionCharacterId(db, r.token, new Date(r.expiresAt.getTime() + 1))).toBeNull();
  });

  it("locks a character after 5 failures in 15 minutes, then unlocks", async () => {
    for (let i = 0; i < 5; i++) {
      await login(db, { characterId: "ana", code: "bad", pepper: PEPPER, now: at(i * 1000) });
    }
    const locked = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: at(10_000) });
    expect(locked).toMatchObject({ ok: false, reason: "locked" });
    if (!locked.ok && locked.reason === "locked") {
      expect(locked.retryAfterSeconds).toBeGreaterThan(0);
      expect(locked.retryAfterSeconds).toBeLessThanOrEqual(LOCK_WINDOW_MS / 1000);
    }
    // Otros personajes no se ven afectados
    expect((await login(db, { characterId: "bea", code: codes.bea, pepper: PEPPER, now: at(10_000) })).ok).toBe(true);
    // Desde otro cliente (otra IP), el dueño sigue entrando: nadie puede bloquear a otro
    expect(
      (await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: at(10_000), clientKey: "phone" })).ok,
    ).toBe(true);
    // Pasada la ventana, vuelve a funcionar
    expect(
      (await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: at(LOCK_WINDOW_MS + 5_000) })).ok,
    ).toBe(true);
  });

  it("prunes the character's attempts once they fall out of the lock window", async () => {
    for (let i = 0; i < 3; i++) {
      await login(db, { characterId: "ana", code: "bad", pepper: PEPPER, now: at(i * 1000) });
    }
    await login(db, { characterId: "bea", code: "bad", pepper: PEPPER, now: at(0) });
    const later = at(LOCK_WINDOW_MS + 60_000);
    await login(db, { characterId: "ana", code: "bad", pepper: PEPPER, now: later });

    const ana = await db
      .select({ attemptedAt: loginAttempts.attemptedAt })
      .from(loginAttempts)
      .where(eq(loginAttempts.characterId, "ana"));
    expect(ana.map((r) => r.attemptedAt.getTime())).toEqual([later.getTime()]);
    // Solo se purga el personaje que intenta entrar
    const bea = await db.select({ n: count() }).from(loginAttempts).where(eq(loginAttempts.characterId, "bea"));
    expect(bea[0].n).toBe(1);
  });

  it("concurrent wrong attempts cannot exceed the limit", async () => {
    const results = await Promise.all(
      Array.from({ length: 30 }, (_, i) =>
        login(db, { characterId: "ana", code: "bad", pepper: PEPPER, now: at(i), clientKey: "attacker" }),
      ),
    );
    expect(results.filter((r) => !r.ok && r.reason === "invalid")).toHaveLength(MAX_FAILED_ATTEMPTS);
    expect(results.filter((r) => !r.ok && r.reason === "locked")).toHaveLength(30 - MAX_FAILED_ATTEMPTS);
    const rows = await db.select({ n: count() }).from(loginAttempts).where(eq(loginAttempts.characterId, "ana"));
    expect(rows[0].n).toBe(MAX_FAILED_ATTEMPTS);
  });

  it("a login racing a code rotation never leaves a session for the old code", async () => {
    const [loginResult] = await Promise.all([
      login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 }),
      rotateCode(db, { characterId: "ana", pepper: PEPPER, now: t0 }),
    ]);
    // O el login fue antes (y la rotación borró su sesión) o después (y el código viejo ya no vale)
    if (loginResult.ok) expect(await getSessionCharacterId(db, loginResult.token, t0)).toBeNull();
    expect(await countActiveSessions(db, "ana", t0)).toBe(0);
  });

  it("rotating a code invalidates the old code and every session of that character", async () => {
    const s1 = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    const s2 = await login(db, { characterId: "bea", code: codes.bea, pepper: PEPPER, now: t0 });
    if (!s1.ok || !s2.ok) throw new Error("login failed");
    const fresh = await rotateCode(db, { characterId: "ana", pepper: PEPPER, now: at(1000) });
    expect(fresh).not.toBe(codes.ana);
    expect(await getSessionCharacterId(db, s1.token, at(2000))).toBeNull();
    expect(await getSessionCharacterId(db, s2.token, at(2000))).toBe("bea");
    expect((await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: at(3000) })).ok).toBe(false);
    expect((await login(db, { characterId: "ana", code: fresh, pepper: PEPPER, now: at(3000) })).ok).toBe(true);
    // Sigue vinculada
    expect((await getLinkStatuses(db)).find((s) => s.id === "ana")?.linked).toBe(true);
  });

  it("refuses to rotate an unknown character", async () => {
    await expect(rotateCode(db, { characterId: "nobody", pepper: PEPPER, now: t0 })).rejects.toThrow();
  });
});

describe("draw", () => {
  it("is blocked while someone is not linked, and reports who", async () => {
    await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    const result = await runDraw(db, drawInput());
    expect(result).toEqual({ ok: false, error: "NOT_ALL_LINKED", missing: ["bea", "carl", "dani"] });
    expect((await getEventStatus(db)).drawStatus).toBe("pending");
    expect((await db.select({ n: count() }).from(assignments))[0].n).toBe(0);
  });

  it("stores one valid assignment per person once everyone is linked", async () => {
    await loginAll();
    expect(await runDraw(db, drawInput())).toEqual({ ok: true, count: 4 });
    const rows = await db.select().from(assignments);
    expect(rows).toHaveLength(4);
    expect(new Set(rows.map((r) => r.receiverId))).toEqual(new Set(IDS));
    for (const r of rows) expect(r.giverId).not.toBe(r.receiverId);
    expect((await getEventStatus(db)).drawStatus).toBe("done");
  });

  it("cannot run twice: the second call keeps the first result", async () => {
    await loginAll();
    await runDraw(db, drawInput());
    const before = await db.select().from(assignments).orderBy(assignments.giverId);
    expect(await runDraw(db, drawInput())).toEqual({ ok: false, error: "ALREADY_DONE" });
    expect(await db.select().from(assignments).orderBy(assignments.giverId)).toEqual(before);
  });

  it("10 concurrent draws produce exactly one set of assignments", async () => {
    await loginAll();
    const results = await Promise.all(Array.from({ length: 10 }, () => runDraw(db, drawInput())));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.error === "ALREADY_DONE")).toHaveLength(9);
    expect((await db.select({ n: count() }).from(assignments))[0].n).toBe(4);
  });

  it("rolls back when exclusions make it impossible", async () => {
    await loginAll();
    const result = await runDraw(db, {
      ...drawInput(),
      exclusions: [
        ["ana", "bea"],
        ["ana", "carl"],
        ["ana", "dani"],
      ],
    });
    expect(result).toEqual({ ok: false, error: "NO_SOLUTION" });
    expect((await getEventStatus(db)).drawStatus).toBe("pending");
    expect((await db.select({ n: count() }).from(assignments))[0].n).toBe(0);
  });

  it("each participant only reads their own assignment; it survives re-login", async () => {
    await loginAll();
    await runDraw(db, drawInput());
    const mine = await getMyAssignment(db, "ana");
    expect(mine).not.toBeNull();
    expect(mine!.receiverId).not.toBe("ana");
    // Desde otro dispositivo, la misma asignación
    const again = await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: at(5000) });
    expect(again.ok).toBe(true);
    expect(await getMyAssignment(db, "ana")).toEqual(mine);
    // Alguien sin asignación (id inexistente) no obtiene nada
    expect(await getMyAssignment(db, "nobody")).toBeNull();
  });

  it("reveal marks the first time only and progress exposes counts, not pairs", async () => {
    await loginAll();
    await runDraw(db, drawInput());
    const first = await revealMyAssignment(db, "ana", at(1000));
    const second = await revealMyAssignment(db, "ana", at(9000));
    expect(first?.revealedAt).toEqual(at(1000));
    expect(second?.revealedAt).toEqual(at(1000));
    expect(second?.receiverId).toBe(first?.receiverId);
    expect(await getRevealProgress(db)).toEqual({ total: 4, revealed: 1 });
  });

  it("reveal before the draw returns nothing", async () => {
    expect(await revealMyAssignment(db, "ana", t0)).toBeNull();
  });

  it("database constraints forbid self-assignment and duplicated receivers", async () => {
    await expect(db.insert(assignments).values({ giverId: "ana", receiverId: "ana" })).rejects.toThrow();
    await db.insert(assignments).values({ giverId: "ana", receiverId: "bea" });
    await expect(db.insert(assignments).values({ giverId: "carl", receiverId: "bea" })).rejects.toThrow();
  });
});

describe("setup", () => {
  it("ensureBaseRows is idempotent and does not wipe codes or links", async () => {
    await login(db, { characterId: "ana", code: codes.ana, pepper: PEPPER, now: t0 });
    await ensureBaseRows(db, [...IDS, "eva"]);
    const rows = await db.select().from(characters);
    expect(rows).toHaveLength(5);
    expect(rows.find((r) => r.id === "ana")?.linkedAt).not.toBeNull();
    expect(rows.find((r) => r.id === "ana")?.codeHash).not.toBeNull();
  });
});
