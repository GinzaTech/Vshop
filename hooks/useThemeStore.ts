import type AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { ThemeMode } from "~/constants/DesignSystem";

export const THEME_STORAGE_KEY = "vshop:appearance:v1";
type ThemeStorage = Pick<typeof AsyncStorage, "getItem" | "setItem">;
type ThemeState = {
  mode: ThemeMode;
  hydrated: boolean;
  saving: boolean;
  persistenceError: boolean;
  hydrate: () => Promise<void>;
  setMode: (mode: ThemeMode) => Promise<void>;
};

/** Preferences never touch account stores. A late read/write cannot undo a newer choice. */
export function createThemePreferenceStore(storage: ThemeStorage) {
  let revision = 0;
  let hydration: Promise<void> | undefined;
  let writes: Promise<void> = Promise.resolve();
  return create<ThemeState>((set, get) => ({
    mode: "light", hydrated: false, saving: false, persistenceError: false,
    hydrate: () => {
      if (hydration) return hydration;
      const startedAt = revision;
      hydration = (async () => {
        try {
          const stored = await storage.getItem(THEME_STORAGE_KEY);
          if (revision === startedAt && (stored === "light" || stored === "dark")) set({ mode: stored });
        } catch {
          if (revision === startedAt) set({ persistenceError: true });
        } finally {
          set({ hydrated: true });
        }
      })();
      return hydration;
    },
    setMode: (mode) => {
      if (mode !== "light" && mode !== "dark") return Promise.resolve();
      const selectedAt = ++revision;
      set({ mode, saving: true, persistenceError: false });
      writes = writes.then(async () => {
        try {
          await storage.setItem(THEME_STORAGE_KEY, mode);
          if (revision === selectedAt) set({ saving: false, persistenceError: false });
        } catch {
          if (revision === selectedAt && get().mode === mode) set({ saving: false, persistenceError: true });
        }
      });
      return writes;
    },
  }));
}

// Resolve native storage only when used. Rendering a themed component has no I/O.
const storage: ThemeStorage = {
  getItem: async (key) => (await import("@react-native-async-storage/async-storage")).default.getItem(key),
  setItem: async (key, value) => (await import("@react-native-async-storage/async-storage")).default.setItem(key, value),
};
export const useThemeStore = createThemePreferenceStore(storage);
