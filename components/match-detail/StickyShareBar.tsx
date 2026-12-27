import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== StickyShareBar.tsx =====
// Thanh chia sẻ cố định đáy màn chi tiết trận, chèn safe-area bottom.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "~/hooks/useAppTranslation";

import AppIcon from "~/components/ui/AppIcon";
import {
  MATCH_COLORS,
  MATCH_LAYOUT,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";

/**
 * StickyShareBarProps – Props của StickyShareBar.
 *
 * @param onShare – Callback khi bấm nút chia sẻ trận.
 */
type StickyShareBarProps = {
  onShare: () => void;
};

/**
 * StickyShareBar – Thanh nút "Chia sẻ" full-width ghim dưới màn hình.
 * Padding dưới tự thích ứng safe-area (insets.bottom, tối thiểu 6).
 * Thuần presentational, không side effect.
 *
 * @param onShare – Callback chia sẻ (xem StickyShareBarProps).
 * @returns View thanh ngang chứa nút share.
 */
export function StickyShareBar({ onShare }: StickyShareBarProps) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View style={[themedStyles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      <SignalPress
        accessibilityRole="button"
        accessibilityLabel={t("match_ui.actions.share_match")}
        testID="match-detail-share-button"
        onPress={onShare}
        style={({ pressed }) => [
          themedStyles.shareButton,
          pressed && themedStyles.shareButtonPressed,
        ]}
      >
        <AppIcon
          name="share"
          size={21}
          color={themedStyles.shareLabel.color}
          decorative
        />
        <Text style={themedStyles.shareLabel}>{t("match_ui.actions.share")}</Text>
      </SignalPress>
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  bar: {
    minHeight: MATCH_LAYOUT.shareBarHeight,
    justifyContent: "center",
    paddingHorizontal: MATCH_SPACING.lg,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  shareButton: {
    minHeight: MATCH_LAYOUT.minTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: MATCH_SPACING.sm,
    borderRadius: MATCH_RADIUS.medium,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).tabIndicator,
  },
  shareButtonPressed: {
    opacity: 0.78,
  },
  shareLabel: {
    color: theme.COLORS.BACKGROUND,
    fontSize: 14,
    fontWeight: "800",
  },
})));
