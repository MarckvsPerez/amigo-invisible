/** Devuelve un entero uniforme en [0, maxExclusive). */
export type Rng = (maxExclusive: number) => number;

export type Assignment = { giverId: string; receiverId: string };

export type DrawResult =
  | { ok: true; assignments: Assignment[] }
  | { ok: false; error: "TOO_FEW" | "NO_SOLUTION" | "UNKNOWN_ID" | "DUPLICATE_ID" };

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`);

/**
 * Genera un sorteo válido: nadie se regala a sí mismo, cada persona regala y recibe
 * exactamente una vez y ninguna pareja excluida se toca (en ningún sentido).
 * Backtracking con candidatos barajados: suficiente para grupos de amigos.
 */
export function drawAssignments(
  ids: readonly string[],
  exclusions: ReadonlyArray<readonly [string, string]>,
  rng: Rng,
): DrawResult {
  if (ids.length < 2) return { ok: false, error: "TOO_FEW" };
  if (new Set(ids).size !== ids.length) return { ok: false, error: "DUPLICATE_ID" };
  const known = new Set(ids);
  if (exclusions.some(([a, b]) => !known.has(a) || !known.has(b))) {
    return { ok: false, error: "UNKNOWN_ID" };
  }

  const excluded = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  const allowed = (giver: string, receiver: string) =>
    giver !== receiver && !excluded.has(pairKey(giver, receiver));

  const givers = shuffle(ids, rng);
  const used = new Set<string>();
  const result: Assignment[] = [];

  const solve = (index: number): boolean => {
    if (index === givers.length) return true;
    const giver = givers[index];
    for (const receiver of shuffle(ids, rng)) {
      if (used.has(receiver) || !allowed(giver, receiver)) continue;
      used.add(receiver);
      result.push({ giverId: giver, receiverId: receiver });
      if (solve(index + 1)) return true;
      result.pop();
      used.delete(receiver);
    }
    return false;
  };

  return solve(0) ? { ok: true, assignments: result } : { ok: false, error: "NO_SOLUTION" };
}
