import { createThemePreferenceStore, THEME_STORAGE_KEY } from "~/hooks/useThemeStore";
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

it.each(["light", "dark"] as const)("restores the saved %s appearance", async (mode) => {
  const storage = { getItem: jest.fn().mockResolvedValue(mode), setItem: jest.fn() };
  const store = createThemePreferenceStore(storage);
  await Promise.all([store.getState().hydrate(), store.getState().hydrate()]);
  expect(store.getState()).toMatchObject({ mode, hydrated: true, persistenceError: false });
  expect(storage.getItem).toHaveBeenCalledTimes(1);
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("ignores invalid storage and does not erase it during hydration", async () => {
  const storage = { getItem: jest.fn().mockResolvedValue('{broken'), setItem: jest.fn() };
  const store = createThemePreferenceStore(storage);
  await store.getState().hydrate();
  expect(store.getState().mode).toBe("light");
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("does not replace a fresh choice with a late storage read", async () => {
  const read = deferred<string | null>();
  const store = createThemePreferenceStore({ getItem: () => read.promise, setItem: jest.fn().mockResolvedValue(undefined) });
  const hydration = store.getState().hydrate();
  await store.getState().setMode("dark");
  read.resolve("light"); await hydration;
  expect(store.getState().mode).toBe("dark");
});

it("applies choices immediately and serializes rapid writes so the last choice survives restart", async () => {
  const first = deferred<void>();
  const storage = { getItem: jest.fn().mockResolvedValue(null), setItem: jest.fn().mockImplementationOnce(() => first.promise).mockResolvedValue(undefined) };
  const store = createThemePreferenceStore(storage);
  const a = store.getState().setMode("dark");
  const b = store.getState().setMode("light");
  expect(store.getState()).toMatchObject({ mode: "light", saving: true });
  await Promise.resolve();
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  first.resolve(); await Promise.all([a, b]);
  expect(storage.setItem.mock.calls).toEqual([[THEME_STORAGE_KEY, "dark"], [THEME_STORAGE_KEY, "light"]]);
  expect(store.getState()).toMatchObject({ mode: "light", saving: false });
});

it("keeps the chosen appearance on storage errors and retries without a mode change", async () => {
  const storage = { getItem: jest.fn().mockRejectedValue(new Error("offline")), setItem: jest.fn().mockRejectedValueOnce(new Error("full")).mockResolvedValue(undefined) };
  const store = createThemePreferenceStore(storage);
  await store.getState().hydrate();
  expect(store.getState()).toMatchObject({ hydrated: true, persistenceError: true });
  await store.getState().setMode("dark");
  expect(store.getState()).toMatchObject({ mode: "dark", persistenceError: true, saving: false });
  await store.getState().setMode("dark");
  expect(store.getState()).toMatchObject({ mode: "dark", persistenceError: false, saving: false });
});
