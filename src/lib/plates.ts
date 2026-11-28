export type PlateLoad = {
  /** Plates for ONE side, heaviest first. */
  perSide: number[];
  /** What the bar/machine actually weighs with those plates. */
  loaded: number;
  /** target - loaded (0 when exact). */
  diff: number;
  /** True when the target is lighter than the empty bar/sled. */
  belowBase: boolean;
};

/**
 * Splits (target - base) evenly over two sides and fills each side with the
 * heaviest plates first. All numbers are in the same unit (kg or lbs).
 * Works in hundredths to avoid floating-point drift (2.5 + 1.25 ...).
 */
export function loadPlates(target: number, base: number, plates: number[]): PlateLoad {
  const c = (n: number) => Math.round(n * 100);
  const t = c(target);
  const b = c(base);
  if (t <= b) return { perSide: [], loaded: base, diff: (t - b) / 100, belowBase: t < b };
  let side = Math.floor((t - b) / 2);
  const perSide: number[] = [];
  for (const p of [...plates].sort((x, y) => y - x).map(c)) {
    if (p <= 0) continue;
    while (side >= p) {
      perSide.push(p / 100);
      side -= p;
    }
  }
  const loaded = b + 2 * perSide.reduce((a, p) => a + c(p), 0);
  return { perSide, loaded: loaded / 100, diff: (t - loaded) / 100, belowBase: false };
}

/** [45, 45, 45, 25, 5] -> "3 × 45, 25, 5" */
export function plateSummary(perSide: number[]) {
  const groups: { p: number; n: number }[] = [];
  for (const p of perSide) {
    const g = groups[groups.length - 1];
    if (g && g.p === p) g.n++;
    else groups.push({ p, n: 1 });
  }
  return groups.map((g) => (g.n > 1 ? `${g.n} × ${g.p}` : `${g.p}`)).join(', ');
}
