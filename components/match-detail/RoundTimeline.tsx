import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== RoundTimeline.tsx =====
// Timeline các vòng của trận: mỗi vòng một ô bấm được, hiển thị đội thắng
// (màu), kết thúc vòng (icon), số kill/chết của người chơi đang chọn.
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import AppIcon from "~/components/ui/AppIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import type { AppIconName } from "~/components/ui/app-icon-registry";
import {
  MATCH_COLORS,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";
import type { RoundDetail } from "~/types/match-ui";

/**
 * RoundTimelineProps – Props của RoundTimeline.
 *
 * @param rounds – Danh sách chi tiết từng vòng (kết quả, sự kiện, đội thắng).
 * @param selectedPlayerId – Người chơi đang chọn (tính kill/chết trên ô).
 * @param selectedRoundNumber – Vòng đang chọn (null nếu chưa chọn).
 * @param onSelectRound – Callback khi bấm một vòng.
 */
type RoundTimelineProps = {
  rounds: RoundDetail[];
  selectedPlayerId: string;
  selectedRoundNumber: number | null;
  onSelectRound: (roundNumber: number) => void;
};

// CELL_WIDTH: Chiều rộng cố định của một ô vòng (dùng tính scroll căn giữa)
const CELL_WIDTH = 48;

/**
 * outcomeIcon – Ánh xạ exhaustive kết thúc vòng → semantic AppIcon.
 * @param outcome – Loại kết thúc vòng (defuse/detonate/hết giờ/đầu hàng/kill).
 * @returns Semantic token tương ứng với kết quả vòng.
 */
const ROUND_OUTCOME_ICONS = {
  elimination: "roundElimination",
  spike_defused: "roundSpikeDefused",
  spike_detonated: "roundSpikeDetonated",
  surrender: "roundSurrender",
  time_expired: "roundTimeExpired",
  unknown: "unknown",
} as const satisfies Record<RoundDetail["outcome"], AppIconName>;

const outcomeIcon = (outcome: RoundDetail["outcome"]): AppIconName =>
  ROUND_OUTCOME_ICONS[outcome];

/**
 * RoundTimeline – Dải timeline cuộn ngang các vòng (memo hoá).
 * Mỗi ô: thanh màu đội thắng + icon kết thúc + badge kill (số) hoặc icon
 * chết, số vòng bên dưới. Bấm ô sẽ chọn vòng và cuộn để căn giữa ô đó.
 * Thuần presentational, không side effect.
 *
 * @param rounds – Danh sách vòng (xem RoundTimelineProps).
 * @param selectedPlayerId – Người chơi đang chọn.
 * @param selectedRoundNumber – Vòng đang chọn.
 * @param onSelectRound – Callback chọn vòng.
 * @returns View section với tiêu đề, số vòng và ScrollView timeline
 *          (hoặc text "partial" khi không có dữ liệu).
 */
export const RoundTimeline = React.memo(function RoundTimeline({
  rounds,
  selectedPlayerId,
  selectedRoundNumber,
  onSelectRound,
}: RoundTimelineProps) {
  const themedStyles = useThemeValue(styles);
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const { t } = useTranslation();
  const { width } = useAppWindowDimensions();
  // scrollRef: điều khiển cuộn ngang để căn giữa ô vòng được chọn
  const scrollRef = React.useRef<ScrollView>(null);

  // selectRound: chọn vòng + cuộn ngang đưa ô về giữa màn hình
  const selectRound = (roundNumber: number, index: number) => {
    onSelectRound(roundNumber);
    scrollRef.current?.scrollTo({
      x: Math.max(0, index * CELL_WIDTH - width / 2 + CELL_WIDTH),
      animated: true,
    });
  };

  return (
    <View style={themedStyles.section}>
      <View style={themedStyles.headingRow}>
        <Text style={themedStyles.heading}>{t("match_ui.round.timeline")}</Text>
        <Text style={themedStyles.roundCount}>
          {t("match_ui.round.count", { count: rounds.length })}
        </Text>
      </View>
      {rounds.length === 0 ? (
        <Text style={themedStyles.emptyText}>{t("match_ui.states.partial")}</Text>
      ) : (
        <ScrollView
          ref={scrollRef}
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={themedStyles.content}
        >
          {rounds.map((round, index) => {
            const selected = selectedRoundNumber === round.roundNumber;
            const kills = round.events.filter(
              (event) =>
                event.type === "kill" && event.actorPlayerId === selectedPlayerId
            ).length;
            const died = round.events.some(
              (event) =>
                event.type === "kill" && event.targetPlayerId === selectedPlayerId
            );
            const teamColor =
              round.winningTeam === "A"
                ? themedMATCH_COLORS.teamA
                : themedMATCH_COLORS.teamB;

            return (
              <SignalPress
                key={round.roundNumber}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${t("match_ui.round.label", { number: round.roundNumber })}, ${t("match_ui.round.winner")} ${round.winningTeam}`}
                onPress={() => selectRound(round.roundNumber, index)}
                style={({ pressed }) => [
                  themedStyles.cell,
                  pressed && themedStyles.cellPressed,
                ]}
              >
                <View
                  style={[
                    themedStyles.roundBar,
                    { backgroundColor: teamColor },
                    selected && themedStyles.roundBarSelected,
                  ]}
                >
                  <AppIcon
                    name={outcomeIcon(round.outcome)}
                    size={16}
                    color={themedMATCH_COLORS.appBackground}
                    decorative
                  />
                  {kills > 0 ? (
                    <View style={themedStyles.eventBadge}>
                      <AppIcon
                        name="skull"
                        size={11}
                        color={themedMATCH_COLORS.appBackground}
                        decorative
                      />
                      <Text style={themedStyles.eventCount}>{kills}</Text>
                    </View>
                  ) : died ? (
                    <AppIcon
                      name="skull"
                      size={13}
                      color={themedMATCH_COLORS.appBackground}
                      decorative
                    />
                  ) : null}
                </View>
                <Text style={[themedStyles.roundNumber, selected && themedStyles.roundNumberSelected]}>
                  {round.roundNumber}
                </Text>
              </SignalPress>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
});

const styles = createThemeValue((theme) => (StyleSheet.create({
  section: {
    paddingVertical: MATCH_SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: MATCH_SPACING.lg,
  },
  heading: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 18,
    fontWeight: "900",
  },
  roundCount: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  content: {
    gap: MATCH_SPACING.xs,
    paddingHorizontal: MATCH_SPACING.lg,
    paddingTop: MATCH_SPACING.md,
  },
  cell: {
    width: CELL_WIDTH,
    minHeight: 86,
    alignItems: "center",
  },
  cellPressed: {
    opacity: 0.7,
  },
  roundBar: {
    width: 40,
    height: 58,
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: MATCH_SPACING.xs,
    borderRadius: MATCH_RADIUS.medium,
    borderWidth: 2,
    borderColor: "transparent",
  },
  roundBarSelected: {
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
  },
  eventBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  eventCount: {
    color: theme.COLORS.BACKGROUND,
    fontSize: 11,
    fontWeight: "800",
  },
  roundNumber: {
    marginTop: MATCH_SPACING.xs,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 10,
    fontWeight: "700",
  },
  roundNumberSelected: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
  },
  emptyText: {
    margin: MATCH_SPACING.lg,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 12,
  },
})));
