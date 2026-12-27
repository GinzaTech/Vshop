// Episodes 1–4 reuse tiers 21–24 for Immortal/Radiant. Never merge their
// entries into the current scale, even when the API changes table order.
export function currentCompetitiveTiers<T extends { tier?: number }>(
  sets?: readonly { tiers?: readonly T[] }[] | null,
): readonly T[] {
  let best: readonly T[] = [];
  let highest = 0;
  for (const set of sets ?? []) {
    if (!Array.isArray(set?.tiers)) continue;
    let max = 0;
    for (const entry of set.tiers) {
      const id = Number(entry?.tier);
      if (Number.isInteger(id) && id > max) max = id;
    }
    if (max >= highest) {
      best = set.tiers;
      highest = max;
    }
  }
  return best;
}
