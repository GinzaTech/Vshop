import { DESIGN_THEMES, type DesignTheme, type ThemeMode } from "./DesignSystem";

// Each module computes two immutable variants once. No global palette mutation,
// color-string replacement, render-time StyleSheet creation or navigator remount.
const values = new WeakMap<object, Record<ThemeMode, object>>();

export function createThemeValue<T extends object>(factory: (theme: DesignTheme) => T): T {
  const light = factory(DESIGN_THEMES.light);
  const dark = factory(DESIGN_THEMES.dark);
  values.set(light, { light, dark });
  values.set(dark, { light, dark });
  return light;
}

export function resolveThemeValue<T extends object>(value: T, mode: ThemeMode): T {
  return (values.get(value)?.[mode] ?? value) as T;
}
