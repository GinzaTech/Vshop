import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeValorantShard } from "~/utils/misc";

type RegionStorage = Pick<typeof AsyncStorage, "getItem" | "setItem">;
type StartupRegionResult = { kind: "ready"; region: string } | { kind: "unavailable" };
const SHARDS = new Set(["ap", "eu", "kr", "na", "pbe"]);
const validRegion = (value: string | null) => {
  const normalized = normalizeValorantShard(value);
  return SHARDS.has(normalized) ? normalized : "";
};

/** Session identity outranks an optional device preference. A failed preference
 * read is recoverable evidence, never proof that first-run setup is required. */
export async function resolveStartupRegion(sessionRegion: string, storage: RegionStorage = AsyncStorage): Promise<StartupRegionResult> {
  const region = validRegion(sessionRegion);
  if (region) {
    // Preference persistence is best effort and cannot delay authenticated UI.
    void Promise.resolve().then(() => storage.setItem("region", region)).catch(() => undefined);
    return { kind: "ready", region };
  }
  try {
    return { kind: "ready", region: validRegion(await storage.getItem("region")) };
  } catch {
    return { kind: "unavailable" };
  }
}
