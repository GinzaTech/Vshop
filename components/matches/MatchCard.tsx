import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MatchImage } from "~/components/matches/MatchImage";
import AppIcon from "~/components/ui/AppIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import { SignalPress } from "~/components/ui/SignalPress";
import { MATCH_COLORS, MATCH_RADIUS, MATCH_SPACING } from "~/constants/MatchTheme";
import { createThemeValue } from "~/constants/ThemeValues";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useThemeValue } from "~/hooks/useDesignSystem";
import type { MatchHistoryItem } from "~/types/match-ui";
import { formatMatchRelativeTime, formatMetric, formatPercent } from "~/utils/match-ui";
import { formatSessionQueueLabel } from "~/utils/valorant-session";

type MatchCardProps = {
  match: MatchHistoryItem;
  locale: string;
  onPress: (matchId: string) => void;
};

export const MatchCard = React.memo(function MatchCard({ match, locale, onPress }: MatchCardProps) {
  const s = useThemeValue(styles);
  const [pressed, setPressed] = React.useState(false);
  const colors = useThemeValue(MATCH_COLORS);
  const { width, fontScale = 1 } = useAppWindowDimensions();
  const { t } = useTranslation();
  const result = t(`match_ui.result.${match.result}`);
  const resultColor = {
    win: colors.win, loss: colors.loss, draw: colors.warning,
    cancelled: colors.textMuted, unknown: colors.textMuted,
  }[match.result];
  const mode = formatSessionQueueLabel(match.mode, t);
  const time = formatMatchRelativeTime(match.startedAt, locale);
  const score = `${match.teamScore} : ${match.opponentScore}`;
  const { rrChange } = match;
  const rr = rrChange === undefined ? null : `${rrChange > 0 ? "+" : ""}${rrChange} RR`;
  const rrColor = !rrChange ? colors.textMuted : rrChange > 0 ? colors.win : colors.loss;
  const metrics = [
    { key: "kda", value: `${match.kills} / ${match.deaths} / ${match.assists}` },
    { key: "kd", value: formatMetric(match.kd, 2) },
    { key: "acs", value: formatMetric(match.acs) },
    { key: "adr", value: formatMetric(match.adr) },
    { key: "hs", value: formatPercent(match.headshotPercent) },
  ];
  if (match.trs !== undefined) metrics.push({ key: "trs", value: formatMetric(match.trs) });

  // Reserve enough room for a complete score on small phones with large text.
  const available = (width - 60) / fontScale;
  const stacked = available < 240 || (available < 300 && result.length > 12);
  const wrapMetrics = available < (metrics.length === 6 ? 314 : 256);
  const placement = match.placement > 0 ? `#${match.placement}` : null;
  const accessibilityLabel = [
    result, score, match.mapName, mode, match.agent.name, match.rank?.name, placement, rr, time,
    ...metrics.map(({ key, value }) => `${t(`match_ui.metrics.${key}`)} ${value}`),
  ].filter(Boolean).join(", ");

  return (
    <SignalPress
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => onPress(match.id)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[s.card, pressed && s.pressed]}
    >
      <View style={[s.rail, { backgroundColor: resultColor }]} />
      <View style={[s.summary, stacked && s.stacked]}>
        <View style={s.identity}>
          <View style={s.portrait}>
            <MatchImage uri={match.agent.iconUrl} cacheId={`agent:${match.agent.id}:display-icon`}
              style={s.agent} icon="account" iconSize={25} />
            {match.rank ? (
              <View style={s.rank}>
                <MatchImage uri={match.rank.iconUrl} cacheId={`rank:current-v2:${match.rank.tier}:icon`}
                  style={s.rankImage} icon="shield" iconSize={13} contentFit="contain" />
              </View>
            ) : null}
          </View>
          <View style={s.details}>
            <View style={s.mapRow}>
              <Text style={s.map} numberOfLines={1}>{match.mapName}</Text>
              {placement ? <Text style={s.placement}>{placement}</Text> : null}
            </View>
            <Text style={s.mode} numberOfLines={2}>{match.agent.name} · {mode}</Text>
            <Text style={s.time} numberOfLines={1}>{time}</Text>
          </View>
        </View>
        <View style={s.outcome}>
          <View style={[s.result, stacked && s.inlineResult]}>
            <Text style={[s.label, { color: resultColor }]}>{result}</Text>
            <Text style={[s.score, { color: resultColor }]}>{score}</Text>
            {rr ? <Text style={[s.rr, { color: rrColor }]}>{rr}</Text> : null}
          </View>
          <AppIcon name="chevronRight" size={17} color={colors.textMuted} decorative />
        </View>
      </View>
      <View style={s.metrics}>
        {metrics.map(({ key, value }) => (
          <View key={key} style={[
            s.metric,
            key === "kda" && s.kda,
            wrapMetrics && s.wrapped,
            wrapMetrics && key === "kda" && s.wrappedKda,
          ]}>
            <Text style={s.metricLabel}>{t(`match_ui.metrics.${key}`)}</Text>
            <Text style={s.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{value}</Text>
          </View>
        ))}
      </View>
    </SignalPress>
  );
});

const styles = createThemeValue(({ COLORS }) => StyleSheet.create({
  card: {
    marginBottom: MATCH_SPACING.md, paddingVertical: MATCH_SPACING.md,
    paddingLeft: MATCH_SPACING.lg, paddingRight: MATCH_SPACING.md,
    borderRadius: MATCH_RADIUS.card, borderWidth: 1, borderColor: COLORS.BORDER,
    backgroundColor: COLORS.SURFACE, overflow: "hidden",
  },
  pressed: { backgroundColor: COLORS.SURFACE_MUTED },
  rail: { position: "absolute", top: 0, bottom: 0, left: 0, width: 4 },
  summary: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.sm },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  identity: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.md, flexShrink: 1, flexGrow: 1 },
  portrait: { width: 48, height: 48 },
  agent: { width: 48, height: 48, backgroundColor: COLORS.SURFACE_MUTED, borderRadius: MATCH_RADIUS.medium },
  rank: {
    position: "absolute", right: -4, bottom: -4, padding: 2, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: COLORS.BORDER, borderRadius: MATCH_RADIUS.small, backgroundColor: COLORS.SURFACE,
  },
  rankImage: { width: 17, height: 17 },
  details: { flex: 1, minWidth: 0, gap: 2 },
  mapRow: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.sm },
  map: { flexShrink: 1, fontSize: 17, fontWeight: "800", color: COLORS.TEXT_PRIMARY },
  placement: { minWidth: 24, fontSize: 12, fontWeight: "800", color: COLORS.TEXT_SECONDARY },
  mode: { fontSize: 12, fontWeight: "600", color: COLORS.TEXT_SECONDARY },
  time: { fontSize: 11, color: COLORS.TEXT_TERTIARY },
  outcome: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.sm, maxWidth: "100%" },
  result: { alignItems: "flex-end", flexShrink: 1 },
  inlineResult: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", flexGrow: 1, gap: MATCH_SPACING.sm },
  label: { fontSize: 12, fontWeight: "800" },
  score: { fontSize: 23, fontWeight: "900", fontVariant: ["tabular-nums"] },
  rr: { fontSize: 12, fontWeight: "800" },
  metrics: {
    flexDirection: "row", flexWrap: "wrap", rowGap: MATCH_SPACING.sm,
    marginTop: MATCH_SPACING.sm, paddingTop: MATCH_SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.BORDER,
  },
  metric: { flexGrow: 1, flexBasis: 0, alignItems: "center", gap: 2 },
  kda: { flexGrow: 1.88, alignItems: "flex-start" },
  wrapped: { flexBasis: "26%" },
  wrappedKda: { flexBasis: "43%" },
  metricLabel: { color: COLORS.TEXT_TERTIARY, fontSize: 11, fontWeight: "600" },
  value: { color: COLORS.TEXT_PRIMARY, fontSize: 13, fontWeight: "800", fontVariant: ["tabular-nums"] },
}));
