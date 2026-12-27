import { useDesignSystem } from "~/hooks/useDesignSystem";
import React from "react";
import { StyleSheet, View } from "react-native";


// Neutral sampling texture keeps the existing glass renderer contract without
// displaying the retired decorative artwork anywhere behind page contents.
export const MORE_WHITE_WALLPAPER = require("~/assets/generated/production/more-neutral-gray.png") as number;
export function MoreGlassWallpaper(_props: { source?: number | string }) {
  const designTheme = useDesignSystem();
  return <View testID="more-neutral-background" style={[StyleSheet.absoluteFill, { backgroundColor: designTheme.COLORS.BACKGROUND }]}
    pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
  </View>;
}
