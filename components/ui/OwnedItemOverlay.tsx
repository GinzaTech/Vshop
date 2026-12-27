import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import { StyleSheet, View } from "react-native";
import AppIcon from "~/components/ui/AppIcon";
import { RADIUS, SPACING } from "~/constants/DesignSystem";

/** Static artwork treatment; the parent announces ownership and keeps preview enabled. */
export default function OwnedItemOverlay() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  return <>
    <View testID="owned-item-overlay" pointerEvents="none" accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={themedStyles.fade} />
    <View testID="owned-item-check" pointerEvents="none" accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={themedStyles.check}>
      <AppIcon name="check" size={12} color={designTheme.COLORS.PURE_WHITE} decorative />
    </View>
  </>;
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  fade: { ...StyleSheet.absoluteFill, backgroundColor: theme.COLORS.SURFACE, opacity: 0.55 },
  check: { position: "absolute", bottom: SPACING.xs, left: SPACING.xs,
    width: 22, height: 22, borderRadius: RADIUS.chip, backgroundColor: theme.COLORS.SUCCESS,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.COLORS.PURE_WHITE },
})));
