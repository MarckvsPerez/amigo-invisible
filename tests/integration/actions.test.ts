import { beforeEach, describe, expect, it, vi } from "vitest";
import { characterIds, characters } from "@/content/characters";
import { event } from "@/content/event";
import { createPgliteDb, type Db } from "@/server/db/client";
import { getLinkStatuses, login, rotateCode } from "@/server/services/auth";
import { getEventStatus, getMyAssignment, runDraw } from "@/server/services/draw";
import { ensureBaseRows } from "@/server/services/setup";
import { cryptoRng } from "@/domain/codes";
import { getCodePepper } from "@/server/env";

// Las actions dependen de la cookie (next/headers) y de refresh(): sustituimos esa frontera.
const session = vi.hoisted(() => ({
  viewer: null as { characterId: string; isAdmin: boolean } | null,
  db: null as unknown,
  cookie: undefined as string | undefined,
}));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/session", () => ({
  getViewer: async () => session.viewer,
  getAppDb: async () => session.db,
  getClientKey: async () => "test-client",
  setSessionCookie: async (token: string) => {
    session.cookie = token;
  },
  readSessionToken: async () => session.cookie,
  clearSessionCookie: async () => {
    session.cookie = undefined;
  },
}));

const actions = await import("@/app/actions");

const admin = characters.find((c) => c.isAdmin)!;
const player = characters.find((c) => !c.isAdmin)!;
const asAdmin = () => (session.viewer = { characterId: admin.id, isAdmin: true });
const asPlayer = () => (session.viewer = { characterId: player.id, isAdmin: false });
const anonymous = () => (session.viewer = null);

let db: Db;

async function linkEveryone() {
  for (const id of characterIds) {
    const code = await rotateCode(db, { characterId: id, pepper: getCodePepper(), now: new Date() });
    await login(db, { characterId: id, code, pepper: getCodePepper(), now: new Date() });
  }
}

beforeEach(async () => {
  db = await createPgliteDb();
  await ensureBaseRows(db, characterIds);
  session.db = db;
  session.cookie = undefined;
  anonymous();
  delete process.env.EVENT_NOW_OVERRIDE;
});

describe("admin-only actions reject everyone else on the server", () => {
  it("drawAction", async () => {
    await linkEveryone();
    for (const who of [anonymous, asPlayer]) {
      who();
      expect(await actions.drawAction({ status: "idle" })).toMatchObject({ status: "error" });
    }
    expect((await getEventStatus(db)).drawStatus).toBe("pending");

    asAdmin();
    expect(await actions.drawAction({ status: "idle" })).toMatchObject({ status: "ok" });
    expect((await getEventStatus(db)).drawStatus).toBe("done");
  });

  it("rotateCodeAction", async () => {
    const form = new FormData();
    form.set("characterId", player.id);
    for (const who of [anonymous, asPlayer]) {
      who();
      expect(await actions.rotateCodeAction({ status: "idle" }, form)).toMatchObject({ status: "error" });
    }
    expect((await getLinkStatuses(db)).find((s) => s.id === player.id)?.hasCode).toBe(false);

    asAdmin();
    const result = await actions.rotateCodeAction({ status: "idle" }, form);
    expect(result).toMatchObject({ status: "ok", characterId: player.id });
  });

  it("rotating the admin's own code keeps the admin signed in on this device", async () => {
    asAdmin();
    const form = new FormData();
    form.set("characterId", admin.id);
    const result = await actions.rotateCodeAction({ status: "idle" }, form);
    expect(result.status).toBe("ok");
    expect(session.cookie).toBeTruthy();
  });

  it("startDeliveryAction: only the admin, only from the event day", async () => {
    const dayBefore = new Date(new Date(event.deliveryAt).getTime() - 2 * 24 * 3600 * 1000);
    process.env.EVENT_NOW_OVERRIDE = event.deliveryAt;

    for (const who of [anonymous, asPlayer]) {
      who();
      expect(await actions.startDeliveryAction()).toMatchObject({ ok: false });
    }
    expect((await getEventStatus(db)).deliveryStartedAt).toBeNull();

    asAdmin();
    process.env.EVENT_NOW_OVERRIDE = dayBefore.toISOString();
    expect(await actions.startDeliveryAction()).toMatchObject({ ok: false, message: expect.stringContaining("día") });
    expect((await getEventStatus(db)).deliveryStartedAt).toBeNull();

    process.env.EVENT_NOW_OVERRIDE = event.deliveryAt;
    expect(await actions.startDeliveryAction()).toEqual({ ok: true });
    expect((await getEventStatus(db)).deliveryStartedAt).toEqual(new Date(event.deliveryAt));
  });
});

describe("participant actions", () => {
  it("revealAction requires a session and returns only the caller's own assignment", async () => {
    await linkEveryone();
    await runDraw(db, { characterIds, exclusions: [], rng: cryptoRng, now: new Date() });

    anonymous();
    expect(await actions.revealAction()).toMatchObject({ ok: false });

    asPlayer();
    const result = await actions.revealAction();
    const mine = await getMyAssignment(db, player.id);
    expect(result).toEqual({ ok: true, receiverId: mine!.receiverId });
    expect(mine!.revealedAt).not.toBeNull();
  });

  it("loginAction sets the cookie on success and rejects unknown fighters or wrong codes", async () => {
    const code = await rotateCode(db, { characterId: player.id, pepper: getCodePepper(), now: new Date() });
    const form = (id: string, c: string) => {
      const f = new FormData();
      f.set("characterId", id);
      f.set("code", c);
      return f;
    };
    expect(await actions.loginAction({ status: "idle" }, form("nobody", code))).toMatchObject({ status: "error" });
    expect(await actions.loginAction({ status: "idle" }, form(player.id, "nope"))).toMatchObject({ status: "error" });
    expect(session.cookie).toBeUndefined();
    expect(await actions.loginAction({ status: "idle" }, form(player.id, code))).toEqual({ status: "ok" });
    expect(session.cookie).toBeTruthy();
  });
});
