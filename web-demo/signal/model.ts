import { SKINS, type DemoSkin } from "./catalog";

export type DemoSort = "featured" | "price-asc" | "name";
export type DemoFilters = Readonly<{
  query?: string;
  weapon?: string;
  sort?: DemoSort;
  savedOnly?: boolean;
}>;

/** Search accepts Vietnamese accents/crossed d without altering display copy. */
const searchText = (value: string): string => value
  .toLocaleLowerCase("vi")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d")
  .trim();

const names = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

export function filterSkins(
  skins: readonly DemoSkin[],
  filters: DemoFilters,
  saved: ReadonlySet<string>,
): DemoSkin[] {
  const terms = searchText(filters.query ?? "").split(/\s+/).filter(Boolean);
  const weapon = searchText(filters.weapon ?? "all");
  const result = skins.filter((skin) => {
    if (filters.savedOnly && !saved.has(skin.id)) return false;
    if (weapon && weapon !== "all" && searchText(skin.weapon) !== weapon) return false;
    const searchable = searchText(`${skin.name} ${skin.collection} ${skin.weapon}`);
    return terms.every((term) => searchable.includes(term));
  });
  // Sorting a new filtered array preserves the catalogue and stable ties.
  if (filters.sort === "price-asc") result.sort((left, right) => left.price - right.price);
  else if (filters.sort === "name") result.sort((left, right) => names.compare(left.name, right.name));
  return result;
}

/** Accept raw localStorage JSON or a parsed value, retaining known IDs only. */
export function readSavedIds(value: unknown, catalogue: readonly DemoSkin[] = SKINS): Set<string> {
  let candidate: unknown = value;
  if (typeof candidate === "string") {
    try { candidate = JSON.parse(candidate) as unknown; }
    catch { return new Set(); }
  }
  if (!Array.isArray(candidate)) return new Set();
  const known = new Set(catalogue.map((skin) => skin.id));
  return new Set(candidate.filter((id): id is string => typeof id === "string" && known.has(id)));
}

export function toggleSaved(saved: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(saved);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
