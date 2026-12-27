import { getStorefrontDeadline } from "~/utils/storefront-deadlines";

describe("received storefront deadlines", () => {
  it("uses receipt time rather than render time and survives JSON cache round trips", () => {
    const snapshot = JSON.parse(JSON.stringify({ fetchedAt: 1_000_000, remainingSecs: 120 })) as { fetchedAt: number; remainingSecs: number };
    const now = jest.spyOn(Date, "now").mockReturnValue(1_060_000);
    expect(getStorefrontDeadline(snapshot.fetchedAt, snapshot.remainingSecs)).toBe(1_120_000);
    now.mockRestore();
  });

  it.each([undefined, NaN, Infinity, -1, 0])("does not invent receipt time for invalid or legacy evidence %s", (fetchedAt) => {
    expect(getStorefrontDeadline(fetchedAt, 120)).toBe(0);
  });

  it.each([undefined, NaN, Infinity, -1, Number.MAX_VALUE])("rejects invalid or overflowing remaining seconds %s", (duration) => {
    expect(getStorefrontDeadline(1_000_000, duration)).toBe(0);
  });

  it("preserves an expired deadline and accepts zero remaining seconds", () => {
    expect(getStorefrontDeadline(1_000_000, 0)).toBe(1_000_000);
    expect(getStorefrontDeadline(1_000_000, 1)).toBe(1_001_000);
  });
});
