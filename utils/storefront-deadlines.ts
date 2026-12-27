/** Unknown legacy receipt times must never restart a cached offer duration. */
export function getStorefrontDeadline(fetchedAt: number | undefined, remainingSecs: number | undefined): number {
  if (typeof fetchedAt !== "number" || !Number.isFinite(fetchedAt) || fetchedAt <= 0 ||
      typeof remainingSecs !== "number" || !Number.isFinite(remainingSecs) || remainingSecs < 0) return 0;
  const deadline = fetchedAt + remainingSecs * 1000;
  return Number.isSafeInteger(Math.ceil(deadline)) ? deadline : 0;
}
