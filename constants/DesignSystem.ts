// Signal: shared semantic tokens for native screens, navigation and Paper.
// Consumers must subscribe through useDesignSystem/useThemeValue, never mutate tokens.
import { Platform, StyleSheet, type ViewStyle } from "react-native";
import { SIGNAL_THEME } from "./SignalTheme";
export { SIGNAL_THEME } from "./SignalTheme";
export type ThemeMode = "light" | "dark";

export const RADIUS = Platform.OS === "web"
  ? { sm: 2, md: 4, lg: 6, xl: 8, screen: 8, card: 4, chip: 999, button: 4 }
  : { sm: 8, md: 12, lg: 16, xl: 24, screen: 24, card: 18, chip: 999, button: 16 };
export const GLASS_TAB_BAR = {
  horizontalMargin: 14, smallHorizontalMargin: 10, height: 54, smallHeight: 52,
  radius: Platform.OS === "web" ? 8 : 26, maxWidth: 420, insetHorizontal: 3, insetVertical: 2, iconSize: 24,
  labelSize: 11, labelLineHeight: 13, labelMaxFontSizeMultiplier: 1.3, labelGap: 1,
  lensHeight: 50, lensRadius: Platform.OS === "web" ? 4 : 24, lensWidthRatio: 1.26, lensMinWidth: 76,
  lensMaxWidth: 90, magnify: 1.065, contentClearance: 20,
} as const;
// Signal uses flat opaque surfaces; these compatibility tokens keep geometry/API stable.
export const GLASS_SVG_OPACITY = { highlight: 0, highlightSoft: 0, clear: 0, frost: 0, shade: 0 } as const;
export const GLASS_NAV_OPTICS = { innerSeparator: "transparent", fringeLeft: "transparent", fringeRight: "transparent",
  fringeLeftOpacity: 0, fringeRightOpacity: 0, fringeWidth: 0, refractionOffset: 0 } as const;

export function createDesignSystem(mode: ThemeMode) {
  const dark = mode === "dark";
  const COLORS = {
    ACCENT: dark ? SIGNAL_THEME.ember : "#AD3008",
    ACCENT_DEEP: SIGNAL_THEME.ink,
    BACKGROUND: dark ? SIGNAL_THEME.ink : SIGNAL_THEME.bone,
    SURFACE: dark ? SIGNAL_THEME.panel : "#FAF7F0",
    SURFACE_MUTED: dark ? SIGNAL_THEME.raised : SIGNAL_THEME.paper,
    TEXT_PRIMARY: dark ? SIGNAL_THEME.bone : SIGNAL_THEME.ink,
    TEXT_SECONDARY: dark ? "#B7B0A5" : SIGNAL_THEME.graphite,
    TEXT_TERTIARY: dark ? "#AAA398" : "#625B52",
    BORDER: dark ? "#49453F" : "#C3B9AA",
    BORDER_STRONG: dark ? "#797268" : "#8C8171",
    OVERLAY: "rgba(10,10,11,0.55)", MODAL_BACKDROP: "rgba(10,10,11,0.78)",
    PURE_WHITE: "#FFFFFF", PURE_BLACK: SIGNAL_THEME.ink,
    SUCCESS: dark ? "#85D5AA" : "#256B48",
    STATUS_AWAY: dark ? "#EAC57B" : "#805C19", STATUS_BUSY: dark ? "#FF9A8A" : "#A22B1D",
    STATUS_INFO: dark ? "#9ABDE7" : "#305E92",
    WARNING: dark ? "#FF9A8A" : "#A22B1D",
    WARNING_SURFACE: dark ? "#35201D" : "#F5DFD5",
    WARNING_BORDER: dark ? "#9D6156" : "#AD5948",
    VALORANT_RED: "#FF4655", VALORANT_VIOLET: "#7C3AED",
    VALORANT_BLACK: SIGNAL_THEME.ink, VALORANT_DARK_BLUE: "#1F2937",
    GLASS_WHITE: dark ? SIGNAL_THEME.panel : "#FAF7F0",
    GLASS_WHITE_DIM: dark ? SIGNAL_THEME.raised : SIGNAL_THEME.paper,
    GLASS_BORDER: dark ? "#49453F" : "#C3B9AA",
    ON_DARK_SUCCESS: "#85D5AA", ON_DARK_BORDER: "rgba(238,233,223,0.24)", ON_DARK_TEXT: "#C8C2B8",
    SIGNAL: SIGNAL_THEME.signal, ON_SIGNAL: SIGNAL_THEME.ink,
    SIGNAL_TEXT: dark ? SIGNAL_THEME.ember : "#AD3008",
    SELECTED: dark ? "#36251D" : "#F4DACE",
    ON_SELECTED: dark ? SIGNAL_THEME.ember : "#8D290D",
  };
  const GLASS_MATERIAL = {
    surface: COLORS.SURFACE, denseSurface: COLORS.SURFACE, chipSurface: COLORS.SURFACE_MUTED,
    navVeil: COLORS.SURFACE, fallback: COLORS.SURFACE, frost: COLORS.SURFACE,
    lens: COLORS.SELECTED, lensFallback: COLORS.SELECTED, border: COLORS.BORDER,
    innerBorder: COLORS.BORDER, highlight: "transparent", highlightSoft: "transparent", clear: "transparent",
    shade: "transparent", active: COLORS.SIGNAL_TEXT, inactive: COLORS.TEXT_PRIMARY,
  };
  const NAV_GLASS_MATERIAL = {
    opaque: true, veil: COLORS.SURFACE, blurIntensity: 0, fallback: COLORS.SURFACE,
    border: COLORS.BORDER_STRONG, lens: COLORS.SELECTED, nativeLensTint: "transparent",
    clearText: COLORS.TEXT_SECONDARY, clearSelectedText: COLORS.ON_SELECTED,
    text: COLORS.TEXT_SECONDARY, selectedText: COLORS.ON_SELECTED, activeIcon: COLORS.SIGNAL_TEXT,
  };
  const SKIN_PREVIEW_MATERIAL = { activeLevel: "#9D2D0E", surface: COLORS.SURFACE,
    frameFallback: COLORS.SURFACE_MUTED, backdrop: COLORS.OVERLAY };
  const BUNDLE_SURFACE_BORDER = { color: COLORS.BORDER, width: 1 };
  const MORE_GLASS_MATERIAL = {
    background: COLORS.BACKGROUND, silver: COLORS.BORDER, tint: COLORS.SURFACE,
    highlight: COLORS.BORDER, edge: COLORS.BORDER_STRONG, radius: RADIUS.card,
    whiteVeil: 0, refraction: 0, bevelWidth: 0, magnification: 1, wallpaperStrength: 0,
  };
  const GLOBAL_STYLES = StyleSheet.create({
    glassContainer: { backgroundColor: COLORS.SURFACE, borderColor: COLORS.BORDER, borderWidth: 1, overflow: "hidden" },
    shadow: { shadowOpacity: 0, elevation: 0 },
  });
  return { mode, dark, COLORS, GLASS_MATERIAL, NAV_GLASS_MATERIAL, SKIN_PREVIEW_MATERIAL,
    BUNDLE_SURFACE_BORDER, MORE_GLASS_MATERIAL, GLOBAL_STYLES };
}
export type DesignTheme = ReturnType<typeof createDesignSystem>;
export const DESIGN_THEMES: Record<ThemeMode, DesignTheme> = {
  light: createDesignSystem("light"), dark: createDesignSystem("dark"),
};
// Stable default exports for pure utilities and backwards compatible tests.
export const { COLORS, GLASS_MATERIAL, NAV_GLASS_MATERIAL, SKIN_PREVIEW_MATERIAL,
  BUNDLE_SURFACE_BORDER, MORE_GLASS_MATERIAL, GLOBAL_STYLES } = DESIGN_THEMES.light;

export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

/**
 * TYPOGRAPHY – Thang cỡ chữ (px) thống nhất: caption(12) → display(28).
 */
export const TYPOGRAPHY = {
  captionSmall: 11,
  caption: 12,
  bodyCompact: 13,
  bodySmall: 14,
  body: 16,
  titleSmall: 18,
  title: 22,
  display: 28,
} as const;

/**
 * LAYOUT – Hằng số bố cục chung: padding màn hình, gap giữa section,
 * vùng chạm tối thiểu (44px theo chuẩn accessibility) và chiều cao bottom nav.
 */
export const LAYOUT = {
  screenPadding: 20,
  compactScreenPadding: 16,
  sectionGap: 24,
  minTouchTarget: 44,
  bottomNavHeight: 78,
} as const;

/**
 * shadowStyle – Style đổ bóng, xử lý khác nhau giữa nền tảng.
 *
 * - Trên web: dùng boxShadow CSS.
 * - Trên mobile (iOS/Android): dùng shadowColor + shadowOffset + shadowOpacity
 *   + shadowRadius + elevation (Android).
 *
 * Bóng được chia theo cấp để card, navigation và modal dùng đúng độ sâu.
 */
function createShadow(
  y: number,
  blur: number,
  opacity: number,
  elevation: number,
): ViewStyle {
  if (Platform.OS === "web") {
    return { boxShadow: `0px ${y}px ${blur}px rgba(23, 26, 31, ${opacity})` };
  }

  return {
    shadowColor: "#171a1f",
    shadowOffset: { width: 0, height: y },
    shadowOpacity: opacity,
    shadowRadius: blur / 2,
    elevation,
  };
}

/**
 * SHADOWS – Bộ bóng chia cấp (xs → lg) tạo bởi createShadow.
 * none: không bóng; xs/sm: card, chip; md: panel nổi;
 * lg: chỉ dành cho sheet/dialog/popover (không dùng cho card).
 */
export const SHADOWS = {
  none: {} as ViewStyle,
  xs: createShadow(1, 4, 0.04, 1),
  sm: createShadow(2, 8, 0.06, 2),
  md: createShadow(4, 12, 0.1, 4),
  // Reserved for sheets, dialogs and popovers. Never use this for cards.
  lg: createShadow(8, 20, 0.14, 8),
} as const;
