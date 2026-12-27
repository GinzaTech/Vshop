import { createThemeValue } from "~/constants/ThemeValues";

import { getPrimaryTabContentBottomPadding } from "~/constants/Layout";
import type { TopInsetTone } from "~/hooks/useSystemChromeStore";

export type ProfileVisualMode = "profile" | "player-info";

type ProfileChromeTone = {
  primaryNavigation: TopInsetTone;
  topInset: TopInsetTone;
};

/**
 * Data cards retain their dark material on the shared gray page background.
 */
export const PROFILE_INFO_COLORS = createThemeValue((theme) => ({
  accent: theme.COLORS.SIGNAL_TEXT,
  background: theme.COLORS.BACKGROUND,
  border: theme.COLORS.BORDER,
  borderSubtle: theme.COLORS.BORDER,
  card: theme.COLORS.SURFACE,
  divider: theme.COLORS.BORDER,
  negative: theme.COLORS.WARNING,
  positive: theme.COLORS.SUCCESS,
  sectionAccent: theme.COLORS.SIGNAL_TEXT,
  skeletonBase: theme.COLORS.SURFACE_MUTED,
  skeletonHighlight: theme.COLORS.SURFACE_MUTED,
  surfaceSubtle: theme.COLORS.SURFACE_MUTED,
  textMuted: theme.COLORS.TEXT_TERTIARY,
  textPrimary: theme.COLORS.TEXT_PRIMARY,
  textSecondary: theme.COLORS.TEXT_SECONDARY,
} as const));

/** Kích thước hiển thị gọn, nhưng hitSlop vẫn giữ vùng chạm tối thiểu 44dp. */
export const PROFILE_SEASON_SELECTOR_LAYOUT = {
  chipHeight: 30,
  chipHitSlop: { bottom: 7, left: 3, right: 3, top: 7 },
  iconSize: 28,
  panelPaddingVertical: 8,
} as const;

/** Một thang số nổi bật duy nhất giúp bảng tổng quan không bị lệch cấp độ. */
export const PROFILE_INFO_TYPOGRAPHY = {
  summaryMetricValue: 22,
  performanceMetricValue: 22,
  detailMetricValue: 14,
} as const;

/**
 * Player info dùng chrome tối để canvas dữ liệu phủ liền mạch tới status bar.
 */
export function getProfileChromeTone(
  _mode: ProfileVisualMode
): ProfileChromeTone {
  return {
    primaryNavigation: "dark",
    topInset: "light",
  };
}

/**
 * Dùng cùng công thức khoảng trống với các primary tab còn lại.
 */
export function getProfileContentBottomPadding(bottomInset: number) {
  return getPrimaryTabContentBottomPadding(bottomInset);
}
