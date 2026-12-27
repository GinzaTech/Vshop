import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MATCH_SPACING } from "~/constants/MatchTheme";
import { createThemeValue } from "~/constants/ThemeValues";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useThemeValue } from "~/hooks/useDesignSystem";
import type { DailyMatchSummary } from "~/types/match-ui";
import { formatMetric } from "~/utils/match-ui";

type Props = { summary: DailyMatchSummary };

export const DailyMatchSummaryCard = React.memo(function DailyMatchSummaryCard({ summary }: Props) {
  const s = useThemeValue(styles);
  const { t } = useTranslation();

  return (
    <View style={s.row}>
      <View style={s.group}>
        <Text accessibilityRole="header" style={s.date}>{summary.dateLabel}</Text>
        <Text style={s.count}>{t("profile_page.stats.match_count", { count: summary.matchCount })}</Text>
      </View>
      <View style={s.group}>
        {[
          ["K/D", formatMetric(summary.averageKD, 2)],
          ["ADR", formatMetric(summary.averageADR)],
          ["ACS", formatMetric(summary.averageACS)],
        ].map(([label, value]) => (
          <View key={label} style={s.metric} accessible>
            <Text style={s.label}>{label}</Text>
            <Text style={s.value}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = createThemeValue(({ COLORS }) => StyleSheet.create({
  row: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    flexWrap: "wrap", gap: MATCH_SPACING.sm, paddingVertical: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.xs, marginBottom: MATCH_SPACING.xs,
  },
  group: { flexDirection: "row", alignItems: "baseline", gap: MATCH_SPACING.sm, flexWrap: "wrap", maxWidth: "100%" },
  date: { fontSize: 15, fontWeight: "800", color: COLORS.TEXT_PRIMARY },
  count: { fontSize: 12, fontWeight: "600", color: COLORS.TEXT_SECONDARY },
  metric: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.xs },
  label: { fontSize: 11, color: COLORS.TEXT_SECONDARY },
  value: { fontSize: 12, fontWeight: "800", color: COLORS.TEXT_PRIMARY },
}));
