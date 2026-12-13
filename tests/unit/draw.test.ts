import { describe, expect, it } from "vitest";
import { drawAssignments, type Rng } from "@/domain/draw";
import { cryptoRng } from "@/domain/codes";

const ids = ["a", "b", "c", "d", "e", "f"];

function expectValid(assignments: { giverId: string; receiverId: string }[], group: string[]) {
  expect(assignments).toHaveLength(group.length);
  expect(new Set(assignments.map((a) => a.giverId))).toEqual(new Set(group));
  expect(new Set(assignments.map((a) => a.receiverId))).toEqual(new Set(group));
  for (const a of assignments) expect(a.giverId).not.toBe(a.receiverId);
}

describe("drawAssignments", () => {
  it("produces a valid derangement on 1000 runs", () => {
    for (let i = 0; i < 1000; i++) {
      const result = drawAssignments(ids, [], cryptoRng);
      expect(result.ok).toBe(true);
      if (result.ok) expectValid(result.assignments, ids);
    }
  });

  it("works with the minimum of two participants", () => {
    const result = drawAssignments(["a", "b"], [], cryptoRng);
    expect(result).toEqual({
      ok: true,
      assignments: expect.arrayContaining([
        { giverId: "a", receiverId: "b" },
        { giverId: "b", receiverId: "a" },
      ]),
    });
  });

  it("rejects fewer than two participants", () => {
    expect(drawAssignments(["a"], [], cryptoRng)).toEqual({ ok: false, error: "TOO_FEW" });
    expect(drawAssignments([], [], cryptoRng)).toEqual({ ok: false, error: "TOO_FEW" });
  });

  it("respects exclusions in both directions", () => {
    const exclusions: [string, string][] = [
      ["a", "b"],
      ["c", "d"],
    ];
    for (let i = 0; i < 1000; i++) {
      const result = drawAssignments(ids, exclusions, cryptoRng);
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expectValid(result.assignments, ids);
      for (const { giverId, receiverId } of result.assignments) {
        const pair = [giverId, receiverId].sort().join("");
        expect(["ab", "cd"]).not.toContain(pair);
      }
    }
  });

  it("returns NO_SOLUTION when exclusions make it impossible", () => {
    // Con 3 personas y a excluida de b y c, a no puede regalar a nadie.
    const result = drawAssignments(
      ["a", "b", "c"],
      [
        ["a", "b"],
        ["a", "c"],
      ],
      cryptoRng,
    );
    expect(result).toEqual({ ok: false, error: "NO_SOLUTION" });
  });

  it("returns NO_SOLUTION for two people excluded from each other", () => {
    expect(drawAssignments(["a", "b"], [["a", "b"]], cryptoRng)).toEqual({ ok: false, error: "NO_SOLUTION" });
  });

  it("rejects exclusions with unknown ids and duplicated ids", () => {
    expect(drawAssignments(ids, [["a", "zz"]], cryptoRng)).toEqual({ ok: false, error: "UNKNOWN_ID" });
    expect(drawAssignments(["a", "a", "b"], [], cryptoRng)).toEqual({ ok: false, error: "DUPLICATE_ID" });
  });

  it("is deterministic for a given rng", () => {
    const seeded = (): Rng => {
      let state = 42;
      return (max) => {
        state = (state * 1103515245 + 12345) % 2 ** 31;
        return state % max;
      };
    };
    expect(drawAssignments(ids, [], seeded())).toEqual(drawAssignments(ids, [], seeded()));
  });

  it("can produce every receiver for a given giver (not biased to a fixed cycle)", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const result = drawAssignments(ids, [], cryptoRng);
      if (result.ok) seen.add(result.assignments.find((a) => a.giverId === "a")!.receiverId);
    }
    expect(seen).toEqual(new Set(["b", "c", "d", "e", "f"]));
  });
});
