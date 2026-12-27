import { createThemeValue } from "~/constants/ThemeValues";
import type { ViewStyle } from "react-native";



/** One material for the three balances and two rank cards in the Profile hero. */
export const PROFILE_METRIC_CARD_STYLE = createThemeValue((theme) => ({
  backgroundColor: theme.COLORS.SURFACE_MUTED,
  borderColor: theme.COLORS.BORDER,
  borderWidth: 1,
} satisfies ViewStyle));
