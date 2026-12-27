import { DESIGN_THEMES } from "~/constants/DesignSystem";
import { resolveThemeValue } from "~/constants/ThemeValues";
import { useThemeStore } from "./useThemeStore";

export function useDesignSystem() {
  return DESIGN_THEMES[useThemeStore((state) => state.mode)];
}

export function useThemeValue<T extends object>(value: T): T {
  return resolveThemeValue(value, useThemeStore((state) => state.mode));
}
