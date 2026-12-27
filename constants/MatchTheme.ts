import { Platform } from "react-native";
import { createThemeValue } from "./ThemeValues";
/** Match surfaces follow appearance; outcome/team colors remain semantic. */
export const MATCH_COLORS = createThemeValue(({ COLORS, dark }) => ({
  appBackground: COLORS.BACKGROUND, surface: COLORS.SURFACE, surfaceElevated: COLORS.SURFACE_MUTED,
  surfaceSoft: COLORS.SURFACE_MUTED, border: COLORS.BORDER, divider: COLORS.BORDER,
  textPrimary: COLORS.TEXT_PRIMARY, textSecondary: COLORS.TEXT_SECONDARY, textMuted: COLORS.TEXT_TERTIARY,
  win: COLORS.SUCCESS, winBackground: dark ? "#173326" : "#DFEBDC", winBorder: COLORS.SUCCESS,
  loss: COLORS.WARNING, lossBackground: COLORS.WARNING_SURFACE, lossBorder: COLORS.WARNING_BORDER,
  teamA: dark ? "#91D7C2" : "#246454", teamAHeader: "#24594C",
  teamB: dark ? "#FF9A8A" : "#A22B1D", teamBHeader: "#723428",
  tabIndicator: COLORS.SIGNAL_TEXT, accentBlue: COLORS.STATUS_INFO, warning: COLORS.STATUS_AWAY,
  chartGrid: COLORS.BORDER, chartPositive: COLORS.SUCCESS, chartNegative: COLORS.WARNING,
  pressed: COLORS.SELECTED, skeleton: COLORS.SURFACE_MUTED,
}));

/** MATCH_SPACING – Thang khoảng cách (px) cho màn hình trận. */
export const MATCH_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** MATCH_RADIUS – Bán kính bo góc cho card, modal, scoreboard của màn trận. */
export const MATCH_RADIUS = {
  small: Platform.OS === "web" ? 4 : 8,
  medium: Platform.OS === "web" ? 6 : 12,
  large: Platform.OS === "web" ? 8 : 16,
  card: Platform.OS === "web" ? 8 : 18,
  modalTop: 28,
} as const;

/**
 * MATCH_LAYOUT – Hằng số bố cục màn trận: giới hạn chiều rộng nội dung,
 * vùng chạm tối thiểu và kích thước cố định của các hàng scoreboard/share bar.
 */
export const MATCH_LAYOUT = {
  maxContentWidth: 820,
  minTouchTarget: 44,
  scoreboardPlayerWidth: 160,
  scoreboardRowHeight: 52,
  scoreboardHeaderHeight: 44,
  scoreboardTeamHeight: 34,
  shareBarHeight: 58,
} as const;
