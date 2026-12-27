import SignalTab from "~/components/ui/SignalTab";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== MatchDetailTabs.tsx =====
// Thanh tab màn chi tiết trận: chuyển nội dung chi tiết.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import {
  MATCH_COLORS,
  MATCH_LAYOUT,
} from "~/constants/MatchTheme";

/**
 * MatchDetailTab – Bảng điểm, hiệu suất và kinh tế.
 */
export type MatchDetailTab = "scoreboard" | "performance" | "economy";

/**
 * MatchDetailTabsProps – Props của MatchDetailTabs.
 *
 * @param activeTab – Tab đang được chọn.
 * @param onChange – Callback khi người dùng chọn tab khác.
 */
type MatchDetailTabsProps = {
  activeTab: MatchDetailTab;
  onChange: (tab: MatchDetailTab) => void;
};

/**
 * MatchDetailTabs – Tab bar dạng tablist với indicator gạch chân tab active.
 * Thuần presentational, không side effect.
 *
 * @param activeTab – Tab đang active.
 * @param onChange – Callback đổi tab.
 * @returns View tablist chứa 3 nút tab.
 */
export function MatchDetailTabs({
  activeTab,
  onChange,
}: MatchDetailTabsProps) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const tabs: { id: MatchDetailTab; label: string }[] = [
    { id: "scoreboard", label: t("match_ui.tabs.scoreboard") },
    { id: "performance", label: t("match_ui.tabs.performance") },
    { id: "economy", label: t("match_ui.economy.title") },
  ];

  return (
    <View
      accessibilityRole="tablist"
      testID="match-detail-tabs"
      style={themedStyles.tabs}
    >
      {tabs.map((tab) => {
        const selected = tab.id === activeTab;
        return (
          <SignalTab key={tab.id}>
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              testID={`match-detail-tab-${tab.id}`}
              onPress={() => onChange(tab.id)}
              style={({ pressed }) => [
                themedStyles.tab,
                pressed && themedStyles.tabPressed,
              ]}
            >
              <Text style={[themedStyles.label, selected && themedStyles.selectedLabel]}>
                {tab.label}
              </Text>
              <View style={[themedStyles.indicator, selected && themedStyles.selectedIndicator]} />
            </Pressable>
          </SignalTab>
        );
      })}
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  tabs: {
    minHeight: MATCH_LAYOUT.minTouchTarget,
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).appBackground,
  },
  tab: {
    flex: 1,
    minHeight: MATCH_LAYOUT.minTouchTarget,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  tabPressed: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).pressed,
  },
  label: {
    textAlign: "center",
    paddingVertical: 10,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 14,
    fontWeight: "700",
  },
  selectedLabel: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
  },
  indicator: {
    width: "62%",
    height: 3,
    backgroundColor: "transparent",
  },
  selectedIndicator: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).tabIndicator,
  },
})));
