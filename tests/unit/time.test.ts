import { describe, expect, it } from "vitest";
import { calendarDate, describeEventDate, getCountdown, isDeliveryOpen } from "@/domain/time";

const TZ = "Europe/Madrid";

describe("getCountdown", () => {
  it("splits the remaining time", () => {
    const target = new Date("2026-12-24T21:00:00+01:00");
    const now = new Date("2026-12-23T19:58:30+01:00");
    expect(getCountdown(target, now)).toMatchObject({ days: 1, hours: 1, minutes: 1, seconds: 30, done: false });
  });

  it("clamps at zero once the moment has passed", () => {
    const target = new Date("2026-12-24T21:00:00+01:00");
    expect(getCountdown(target, new Date("2026-12-25T00:00:00+01:00"))).toMatchObject({
      totalMs: 0,
      days: 0,
      done: true,
    });
  });

  it("counts real elapsed time across the DST change", () => {
    // 29 de marzo de 2026: en Madrid se pasa de 02:00 a 03:00, el día dura 23h.
    const target = new Date("2026-03-30T00:00:00+02:00");
    const now = new Date("2026-03-29T00:00:00+01:00");
    expect(getCountdown(target, now)).toMatchObject({ days: 0, hours: 23 });
  });
});

describe("isDeliveryOpen", () => {
  const deliveryAt = new Date("2026-12-24T21:00:00+01:00");

  it("is closed the day before, in Madrid time", () => {
    expect(isDeliveryOpen(deliveryAt, new Date("2026-12-23T23:59:00+01:00"), TZ)).toBe(false);
  });

  it("opens at 00:00 Madrid time even if UTC is still the previous day", () => {
    // 00:30 en Madrid = 23:30 UTC del día 23
    const now = new Date("2026-12-23T23:30:00Z");
    expect(calendarDate(now, "UTC")).toBe("2026-12-23");
    expect(isDeliveryOpen(deliveryAt, now, TZ)).toBe(true);
  });

  it("stays open after the event", () => {
    expect(isDeliveryOpen(deliveryAt, new Date("2026-12-26T10:00:00+01:00"), TZ)).toBe(true);
  });
});

describe("describeEventDate", () => {
  it("joins the occasion with the day, without the time, in the event's time zone", () => {
    const at = new Date("2027-01-03T14:00:00+01:00");
    expect(describeEventDate("Comida", at, "Europe/Madrid")).toBe("Comida · domingo 3 de enero");
    expect(describeEventDate("", at, "Europe/Madrid")).toBe("domingo 3 de enero");
    // 00:30 en Madrid sigue siendo el día 3 aunque en UTC sea el 2.
    expect(describeEventDate("", new Date("2027-01-02T23:30:00Z"), "Europe/Madrid")).toBe("domingo 3 de enero");
  });
});
