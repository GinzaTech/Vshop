import { create } from "zustand";

function getStorage() {
  return (require("@react-native-async-storage/async-storage") as typeof import("@react-native-async-storage/async-storage")).default;
}

const defaults = { detect: false, autoOpen: false, score: true, peak: true, activity: false };
export type MatchPreference = keyof typeof defaults;
type Preferences = typeof defaults;
const key = "vshop:match-preferences:v1";
let writes = Promise.resolve();
let hydration: Promise<void> | undefined;
const touched = new Set<MatchPreference>();

export const useMatchPreferences = create<{
  values: Preferences;
  failed: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  toggle: (name: MatchPreference) => void;
}>((set, get) => ({
  values: defaults, failed: false, hydrated: false,
  hydrate: () => hydration ??= (async () => {
    try {
      const storage = getStorage();
      const saved = JSON.parse(await storage.getItem(key) ?? "{}");
      const values = { ...get().values };
      for (const name of Object.keys(defaults) as MatchPreference[]) {
        if (!touched.has(name) && typeof saved?.[name] === "boolean") values[name] = saved[name];
      }
      set({ values });
    } catch { set({ failed: true }); }
    finally { set({ hydrated: true }); }
  })(),
  toggle: name => {
    touched.add(name);
    const values = { ...get().values, [name]: !get().values[name] };
    if ((name === "autoOpen" || name === "activity") && values[name]) {
      values.detect = true;
      touched.add("detect");
    }
    if (name === "detect" && !values.detect) {
      values.autoOpen = false;
      values.activity = false;
      touched.add("activity");
      touched.add("autoOpen");
    }
    set({ values });
    writes = writes.then(async () => {
      await get().hydrate();
      const storage = getStorage();
      await storage.setItem(key, JSON.stringify(get().values));
      set({ failed: false });
    }).catch(() => set({ failed: true }));
  },
}));
