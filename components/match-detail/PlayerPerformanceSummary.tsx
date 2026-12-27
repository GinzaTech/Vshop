import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== PlayerPerformanceSummary.tsx =====
// Khối tóm tắt hiệu suất người chơi đang chọn trong tab Performance:
// ảnh full portrait agent, tên, rank và lưới chỉ số (điểm TB, K/D/A, K/D, ADR).
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import { MatchImage } from "~/components/matches/MatchImage";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import {
  MATCH_COLORS,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";
import type { PlayerPerformanceSummary as PlayerSummary } from "~/types/match-ui";
import { formatMetric } from "~/utils/match-ui";

/**
 * PlayerPerformanceSummaryProps – Props của PlayerPerformanceSummary.
 *
 * @param summary – Dữ liệu tóm tắt hiệu suất: tên, rank, ảnh agent,
 *                  điểm TB, kills/deaths/assists, K/D, ADR.
 */
type PlayerPerformanceSummaryProps = {
  summary: PlayerSummary;
};

/**
 * PlayerPerformanceSummary – Section tóm tắt người chơi (memo hoá).
 * Màn hình hẹp (<= 380px) chuyển sang layout compact (ảnh nhỏ, chữ nhỏ hơn).
 * Thuần presentational, không side effect.
 *
 * @param summary – Dữ liệu tóm tắt hiệu suất (xem props type).
 * @returns View section với artwork agent + thông tin + lưới chỉ số.
 */
export const PlayerPerformanceSummary = React.memo(
  function PlayerPerformanceSummary({ summary }: PlayerPerformanceSummaryProps) {
  const themedStyles = useThemeValue(styles);
    const { t } = useTranslation();
    const { width } = useAppWindowDimensions();
    // compact: chế độ hẹp cho màn hình nhỏ
    const compact = width <= 380;
    // metrics: các cặp [nhãn, giá trị đã format] hiển thị trong lưới
    const metrics = [
      [t("match_ui.performance.avg_score"), formatMetric(summary.averageScore)],
      ["K / D / A", `${summary.kills} / ${summary.deaths} / ${summary.assists}`],
      ["K/D", formatMetric(summary.kd, 2)],
      ["ADR", formatMetric(summary.adr)],
    ] as const;

    return (
      <View style={themedStyles.section}>
        <View style={[themedStyles.artworkShell, compact && themedStyles.artworkShellCompact]}>
          <MatchImage
            uri={summary.agentFullImageUrl}
            cacheId={summary.agentFullImageUrl}
            style={[themedStyles.artwork, compact && themedStyles.artworkCompact]}
            icon="account"
            iconSize={40}
            contentFit="cover"
          />
        </View>
        <View style={themedStyles.content}>
          <Text style={[themedStyles.playerName, compact && themedStyles.playerNameCompact]} numberOfLines={1}>
            {summary.playerName}
          </Text>
          <View style={themedStyles.rankRow}>
            <MatchImage
              uri={summary.rankIconUrl}
              cacheId={`rank:${summary.rankName}:performance`}
              style={themedStyles.rankIcon}
              icon="shield"
              iconSize={14}
              contentFit="contain"
            />
            <Text style={themedStyles.rankName} numberOfLines={1}>
              {summary.rankName}
            </Text>
          </View>
          <View style={themedStyles.metricsGrid}>
            {metrics.map(([label, value]) => (
              <View key={label} style={themedStyles.metric}>
                <Text style={themedStyles.metricLabel} numberOfLines={1}>
                  {label}
                </Text>
                <Text style={themedStyles.metricValue} numberOfLines={1}>
                  {value}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }
);

const styles = createThemeValue((theme) => (StyleSheet.create({
  section: {
    minHeight: 210,
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: MATCH_SPACING.lg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
    overflow: "hidden",
  },
  artworkShell: {
    width: 142,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  artworkShellCompact: {
    width: 118,
  },
  artwork: {
    width: 158,
    height: 208,
  },
  artworkCompact: {
    width: 132,
    height: 198,
  },
  content: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    paddingVertical: MATCH_SPACING.lg,
  },
  playerName: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 24,
    fontWeight: "900",
  },
  playerNameCompact: {
    fontSize: 21,
  },
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MATCH_SPACING.xs,
    marginTop: MATCH_SPACING.xs,
  },
  rankIcon: {
    width: 24,
    height: 24,
    borderRadius: MATCH_RADIUS.small,
  },
  rankName: {
    flexShrink: 1,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: MATCH_SPACING.md,
  },
  metric: {
    width: "50%",
    minHeight: 52,
    justifyContent: "center",
    paddingRight: MATCH_SPACING.sm,
  },
  metricLabel: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 10,
    fontWeight: "700",
  },
  metricValue: {
    marginTop: 2,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 17,
    fontWeight: "900",
  },
})));
