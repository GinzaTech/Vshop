import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SignalPress } from "~/components/ui/SignalPress";
import AppIcon from "~/components/ui/AppIcon";
import { MatchImage } from "~/components/matches/MatchImage";
import { MATCH_COLORS, MATCH_LAYOUT, MATCH_RADIUS, MATCH_SPACING } from "~/constants/MatchTheme";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { useTranslation } from "~/hooks/useAppTranslation";
import type { MatchDetailViewModel, MatchTeam } from "~/types/match-ui";
import { formatSessionQueueLabel } from "~/utils/valorant-session";

type MatchDetailHeaderProps = {
  match: MatchDetailViewModel["match"];
  ownTeam?: MatchTeam;
  rounds?: MatchDetailViewModel["rounds"];
  locale: string;
  onClose: () => void;
};

export function MatchDetailHeader({ match, ownTeam, rounds, locale, onClose }: MatchDetailHeaderProps) {
  const colors = useThemeValue(MATCH_COLORS);
  const { t } = useTranslation();
  const start = new Date(match.startedAt);
  const time = start.getTime() > 0 ? start.toLocaleString(locale, {
    day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
  }) : "--";
  const seconds = Math.round(match.durationSeconds);
  const duration = seconds > 0 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "--";
  const mode = formatSessionQueueLabel(match.mode, t);
  const result = match.result ?? "unknown";
  const resultColor = result === "win" ? colors.win : result === "loss" ? colors.loss
    : result === "draw" ? colors.warning : colors.textSecondary;
  const badge = result === "win" ? colors.winBackground : result === "loss" ? colors.lossBackground : colors.surfaceSoft;
  // The history card always shows the signed-in player first. Keep the same
  // perspective here without changing the team IDs used by round statistics.
  const left = ownTeam ?? "A";
  const right = left === "A" ? "B" : "A";
  const teamColor = (team: MatchTeam) => team === "A" ? colors.teamA : colors.teamB;
  const showRounds = rounds && rounds.length > 0 && rounds.length <= 48 &&
    rounds.length === match.teamAScore + match.teamBScore &&
    rounds.filter(round => round.winningTeam === "A").length === match.teamAScore &&
    rounds.filter(round => round.winningTeam === "B").length === match.teamBScore;

  return (
    <View style={[styles.header, { backgroundColor: colors.surface }]}>
      {match.mapImageUrl && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.art]}>
          <MatchImage uri={match.mapImageUrl} cacheId={`map:${match.mapName}:match-detail-header`}
            style={StyleSheet.absoluteFill} icon="map" />
        </View>
      )}
      <View style={styles.top}>
        <SignalPress accessibilityRole="button" accessibilityLabel={t("match_ui.actions.close_details")}
          onPress={onClose} style={({ pressed }) => [styles.close, { backgroundColor: pressed ? colors.pressed : colors.surfaceSoft }]}>
          <AppIcon name="back" size={22} color={colors.textPrimary} decorative />
        </SignalPress>
        <View style={styles.identity}>
          <View style={styles.title}>
            <Text style={[styles.map, { color: colors.textPrimary }]} numberOfLines={1}>{match.mapName}</Text>
            <Text testID="match-result" style={[styles.badge, { color: resultColor, backgroundColor: badge }]}>
              {t(`match_ui.result.${result}`)}
            </Text>
          </View>
          <View style={styles.meta}>
            <Text style={[styles.info, { color: colors.textSecondary }]}>{mode} · {time}</Text>
            <View style={styles.duration}>
              <AppIcon name="clock" size={13} color={colors.textSecondary} decorative />
              <Text style={[styles.info, { color: colors.textSecondary }]}>{duration}</Text>
            </View>
          </View>
        </View>
      </View>
      <View style={styles.scoreline} accessible>
        <Text style={[styles.team, { color: teamColor(left) }]}>
          {ownTeam ? t("match_ui.teams.own") : t("match_ui.teams.team_a")}
        </Text>
        <Text testID="match-score-left" style={[styles.score, { color: teamColor(left) }]}>
          {left === "A" ? match.teamAScore : match.teamBScore}
        </Text>
        <Text style={[styles.divider, { color: colors.textMuted }]}>:</Text>
        <Text testID="match-score-right" style={[styles.score, { color: teamColor(right) }]}>
          {right === "B" ? match.teamBScore : match.teamAScore}
        </Text>
        <Text style={[styles.team, { color: teamColor(right) }]}>
          {ownTeam ? t("match_ui.teams.opponent") : t("match_ui.teams.team_b")}
        </Text>
      </View>
      {showRounds && <View testID="match-round-strip" pointerEvents="none" style={styles.strip}
        accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {rounds.map(round => <View key={round.roundNumber}
          style={[styles.round, { backgroundColor: teamColor(round.winningTeam) }]} />)}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: MATCH_SPACING.lg, paddingVertical: MATCH_SPACING.md, gap: MATCH_SPACING.sm },
  art: { opacity: 0.14 },
  top: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.sm },
  identity: { flex: 1, gap: MATCH_SPACING.xs },
  title: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.sm },
  map: { fontSize: 23, fontWeight: "900", flexShrink: 1 },
  badge: { fontSize: 12, fontWeight: "800", paddingVertical: 4, paddingHorizontal: 9, borderRadius: MATCH_RADIUS.small,
    overflow: "hidden", maxWidth: "60%" },
  meta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: MATCH_SPACING.sm },
  info: { fontSize: 12, fontWeight: "500", fontVariant: ["tabular-nums"] },
  duration: { flexDirection: "row", gap: MATCH_SPACING.xs, alignItems: "center" },
  close: { width: MATCH_LAYOUT.minTouchTarget, height: MATCH_LAYOUT.minTouchTarget, borderRadius: MATCH_RADIUS.large,
    alignItems: "center", justifyContent: "center" },
  scoreline: { flexDirection: "row", gap: MATCH_SPACING.sm, alignItems: "center" },
  score: { fontSize: 32, fontWeight: "900", fontVariant: ["tabular-nums"], textAlign: "center", minWidth: 44 },
  team: { flex: 1, fontSize: 14, fontWeight: "700", textAlign: "center" },
  divider: { fontSize: 22, fontWeight: "700" },
  strip: { flexDirection: "row", gap: 3 },
  round: { flex: 1, height: 6, borderRadius: 2 },
});
