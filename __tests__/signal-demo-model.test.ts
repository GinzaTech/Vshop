import { filterSkins, readSavedIds, toggleSaved } from "../web-demo/signal/model";
import { BUNDLE_IDS, DAILY_IDS, NIGHT_IDS, SKINS, type DemoSkin } from "../web-demo/signal/catalog";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const skin = (id: string, name: string, weapon: string, price: number, collection = "Demo"): DemoSkin => ({
  id, name, weapon, price, collection, tier: "Premium", image: `./assets/${id}.png`,
  variants: [{ name: "Default", color: "#111111" }], description: "Synthetic offer", owned: false,
});
const catalogue: readonly DemoSkin[] = [
  skin("a", "Vandal Hoàng Gia", "Vandal", 1775, "Prime"),
  skin("b", "Đêm Sương Sheriff", "Sheriff", 2175, "Kuronami"),
  skin("c", "Reaver Vandal", "Vandal", 1775, "Reaver"),
  skin("d", "Oni Phantom", "Phantom", 1775, "Oni"),
];

describe("Signal demo catalogue filtering", () => {
  it("matches Vietnamese text without diacritics, including crossed d, and supports collection/weapon tokens", () => {
    expect(filterSkins(catalogue, { query: "HOANG GIA" }, new Set()).map((item) => item.id)).toEqual(["a"]);
    expect(filterSkins(catalogue, { query: "dem suong" }, new Set()).map((item) => item.id)).toEqual(["b"]);
    expect(filterSkins(catalogue, { query: "sheriff kuronami" }, new Set()).map((item) => item.id)).toEqual(["b"]);
  });

  it("combines search, weapon and saved filters without modifying inputs", () => {
    const saved = new Set(["a", "c"]);
    const snapshot = JSON.stringify(catalogue);
    expect(filterSkins(catalogue, { query: "reaver", weapon: "Vandal", savedOnly: true }, saved).map((item) => item.id)).toEqual(["c"]);
    expect(filterSkins(catalogue, { weapon: "Phantom", savedOnly: true }, saved)).toEqual([]);
    expect(filterSkins(catalogue, { weapon: "all" }, saved)).toEqual(catalogue);
    expect(JSON.stringify(catalogue)).toBe(snapshot);
    expect([...saved]).toEqual(["a", "c"]);
  });

  it("keeps featured order, sorts equal prices stably and sorts names independently", () => {
    expect(filterSkins(catalogue, {}, new Set()).map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
    expect(filterSkins(catalogue, { sort: "price-asc" }, new Set()).map((item) => item.id)).toEqual(["a", "c", "d", "b"]);
    expect(filterSkins(catalogue, { sort: "name" }, new Set()).map((item) => item.id)).toEqual(["b", "d", "c", "a"]);
    expect(catalogue.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("returns a useful empty result for unmatched queries", () => {
    expect(filterSkins(catalogue, { query: "not in the catalogue" }, new Set())).toEqual([]);
  });
});

describe("Signal demo-only saved state", () => {
  it.each([null, undefined, 123, {}, "{bad-json", '"a"', { saved: ["a"] }])("rejects malformed persisted value %p", (value) => {
    expect([...readSavedIds(value, catalogue)]).toEqual([]);
  });

  it("accepts parsed/raw JSON arrays but retains only known unique IDs", () => {
    expect([...readSavedIds(["a", "a", "unknown", null, 12, "c"], catalogue)]).toEqual(["a", "c"]);
    expect([...readSavedIds('["b", "missing", "d"]', catalogue)]).toEqual(["b", "d"]);
  });

  it("toggles immutably so render snapshots and storage snapshots retain their ownership", () => {
    const before: ReadonlySet<string> = new Set(["a"]);
    const added = toggleSaved(before, "b");
    expect([...before]).toEqual(["a"]);
    expect([...added]).toEqual(["a", "b"]);
    const removed = toggleSaved(added, "a");
    expect([...added]).toEqual(["a", "b"]);
    expect([...removed]).toEqual(["b"]);
  });
});

it("keeps offer groups inside the known catalogue and delivers local PNGs for every skin and featured variant", () => {
  expect(SKINS.length).toBeGreaterThanOrEqual(16);
  expect(SKINS.length).toBeLessThanOrEqual(20);
  const known = new Set(SKINS.map((item) => item.id));
  expect(known.size).toBe(SKINS.length);
  expect([DAILY_IDS.length, NIGHT_IDS.length, BUNDLE_IDS.length]).toEqual([4, 6, 5]);
  [...DAILY_IDS, ...NIGHT_IDS, ...BUNDLE_IDS].forEach((id) => expect(known.has(id)).toBe(true));
  const artwork = new Set(SKINS.flatMap((item) => [item.image, ...item.variants.flatMap((variant) => variant.image ? [variant.image] : [])]));
  artwork.forEach((image) => {
    expect(image).toMatch(/^\.\/assets\/[a-z0-9-]+\.png$/);
    const bytes = readFileSync(resolve(__dirname, "../web-demo/signal", image));
    expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });
});
