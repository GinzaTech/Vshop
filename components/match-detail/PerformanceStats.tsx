import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== PerformanceStats.tsx =====
// Tập hợp section chi tiết hiệu suất trong tab Performance: panel chi tiết
// một vòng (sự kiện chiến đấu, kinh tế), chỉ số theo bên (tấn công/phòng ngự),
// bảng đối đầu và bảng vũ khí.
import React from "react";
import { Image, Platform, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import { MatchImage } from "~/components/matches/MatchImage";
import AppIcon from "~/components/ui/AppIcon";
import {
  MATCH_COLORS,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";
import type {
  MatchPlayerRef,
  MatchTeam,
  OpponentBreakdown,
  PlayerSideStats,
  RoundDetail,
  RoundEvent,
  WeaponPerformance,
} from "~/types/match-ui";
import { formatDuration, formatMetric } from "~/utils/match-ui";

// SPIKE_IMAGE: Ảnh spike dùng cho sự kiện plant trong timeline vòng
const SPIKE_IMAGE = require("~/assets/images/spike.png");

/**
 * SectionHeading – Tiêu đề section dùng chung: tiêu đề lớn + phụ đề tuỳ chọn.
 *
 * @param title – Tiêu đề chính của section.
 * @param subtitle – (tuỳ chọn) Dòng phụ thích bên dưới tiêu đề.
 * @returns View tiêu đề section.
 */
const SectionHeading = ({ title, subtitle }: { title: string; subtitle?: string }) => {
  const themedStyles = useThemeValue(styles);
  return (
  <View style={themedStyles.sectionHeading}>
    <Text style={themedStyles.sectionTitle}>{title}</Text>
    {subtitle ? <Text style={themedStyles.sectionSubtitle}>{subtitle}</Text> : null}
  </View>
);
};

/**
 * formatEventTime – Format giây thành "phút:giây" (VD: 95 → "1:35").
 * @param seconds – Thời điểm sự kiện trong vòng (giây).
 * @returns Chuỗi "m:ss", giá trị âm được chặn về 0.
 */
const formatEventTime = (seconds: number) => {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  return `${minutes}:${String(safeSeconds % 60).padStart(2, "0")}`;
};

/**
 * eventRowTone – Chọn màu nền hàng sự kiện theo đội của chủ thể.
 * @param team – Đội của chủ thể sự kiện (A/B/undefined).
 * @returns Style nền tương ứng (teamA/teamB/neutral).
 */
const eventRowTone = (rowStyles: typeof styles, team?: MatchTeam) => {
  if (team === "A") return rowStyles.eventRowTeamA;
  if (team === "B") return rowStyles.eventRowTeamB;
  return rowStyles.eventRowNeutral;
};

/**
 * teamIndicatorTone – Chọn style dải màu cạnh ảnh agent theo đội.
 * @param team – Đội của người chơi (A/B/undefined).
 * @returns Style dải màu tương ứng (xanh A, đỏ B, xám neutral).
 */
const teamIndicatorTone = (rowStyles: typeof styles, team?: MatchTeam) => {
  if (team === "A") return rowStyles.teamAIndicator;
  if (team === "B") return rowStyles.teamBIndicator;
  return rowStyles.neutralIndicator;
};

/**
 * RoundCombatEvent – Một hàng sự kiện trong timeline vòng.
 * Kill: [agent actor | thời điểm | vũ khí | khoảng cách | agent nạn nhân].
 * Objective (plant/defuse/other): icon spike/shield + nhãn mục tiêu.
 * Nền hàng và dải màu cạnh theo đội actor/nạn nhân.
 *
 * @param event – Sự kiện của vòng (kill, plant, defuse...).
 * @param actor – Người chơi gây ra sự kiện (tuỳ chọn).
 * @param target – Người chơi chịu sự kiện (tuỳ chọn, với kill).
 * @param objectiveLabel – Nhãn i18n cho sự kiện objective (đã dịch).
 * @returns View hàng sự kiện đã tô màu theo đội.
 */
function RoundCombatEvent({
  event,
  actor,
  target,
  objectiveLabel,
}: {
  event: RoundEvent;
  actor?: MatchPlayerRef;
  target?: MatchPlayerRef;
  objectiveLabel: string;
}) {
  const themedStyles = useThemeValue(styles);
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const isKill = event.type === "kill";

  return (
    <View style={[themedStyles.combatEventRow, eventRowTone(themedStyles, actor?.team)]}>
      <View style={themedStyles.eventAgent}>
        <MatchImage
          uri={actor?.agentIconUrl}
          cacheId={actor?.agentIconUrl}
          style={themedStyles.eventAgentImage}
          icon="account"
          iconSize={20}
        />
        <View
          style={[
            themedStyles.leftTeamIndicator,
            teamIndicatorTone(themedStyles, actor?.team),
          ]}
        />
      </View>

      <Text style={themedStyles.eventTime}>
        {formatEventTime(event.timestampSeconds)}
      </Text>

      {isKill ? (
        <>
          <View
            style={themedStyles.eventWeaponCell}
            accessible
            accessibilityLabel={event.weaponName}
          >
            <MatchImage
              uri={event.weaponImageUrl}
              cacheId={`round-event:${event.weaponId ?? event.id}:weapon`}
              style={themedStyles.eventWeaponImage}
              icon="weaponPistol"
              iconSize={20}
              contentFit="contain"
            />
          </View>
          <Text style={themedStyles.killDistance}>
            {event.distanceMeters === undefined
              ? ""
              : `${event.distanceMeters} m`}
          </Text>
          <View style={themedStyles.eventAgent}>
            <MatchImage
              uri={target?.agentIconUrl}
              cacheId={target?.agentIconUrl}
              style={themedStyles.eventAgentImage}
              icon="account"
              iconSize={20}
            />
            <View
              style={[
                themedStyles.rightTeamIndicator,
                teamIndicatorTone(themedStyles, target?.team),
              ]}
            />
          </View>
        </>
      ) : (
        <View style={themedStyles.objectiveBody}>
          <View style={themedStyles.objectiveIconCell}>
            {event.type === "plant" ? (
              <Image
                source={SPIKE_IMAGE}
                style={themedStyles.spikeEventImage}
                resizeMode="contain"
                accessibilityLabel={objectiveLabel}
              />
            ) : (
              <AppIcon
                name={
                  event.type === "defuse"
                    ? "roundSpikeDefused"
                    : "objectiveCrosshair"
                }
                size={23}
                color={themedMATCH_COLORS.textPrimary}
                decorative
              />
            )}
          </View>
          <Text style={themedStyles.objectiveLabel} numberOfLines={1}>
            {objectiveLabel}
          </Text>
        </View>
      )}
    </View>
  );
}

/**
 * RoundDetailPanel – Panel chi tiết vòng đang chọn trên timeline.
 * Hiển thị: tóm tắt (đội thắng, kết quả, bên, thời lượng), timeline sự kiện
 * chiến đấu (đã loại round_end, sort theo thời điểm) và tổng kết kinh tế
 * (loadout TB, credits TB của 2 đội, format theo ngôn ngữ i18n).
 *
 * @param round – Vòng đang chọn; null → không render gì.
 * @param selectedPlayerTeam – Đội của người chơi đang chọn (tính "bên").
 * @param players – Danh sách người chơi (map id → agent/tên cho sự kiện).
 * @returns Section chi tiết vòng, hoặc null nếu round rỗng.
 */
export function RoundDetailPanel({
  round,
  selectedPlayerTeam,
  players,
}: {
  round: RoundDetail | null;
  selectedPlayerTeam: MatchTeam;
  players: MatchPlayerRef[];
}) {
  const themedStyles = useThemeValue(styles);
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const { t, i18n } = useTranslation();
  // numberFormatter: format số theo ngôn ngữ hiện tại (không số thập phân)
  const numberFormatter = React.useMemo(
    () =>
      new Intl.NumberFormat(i18n.language || "en", {
        maximumFractionDigits: 0,
      }),
    [i18n.language]
  );
  if (!round) return null;
  // side: bên (attack/defense) của người chơi đang chọn trong vòng này
  const side =
    selectedPlayerTeam === "A"
      ? round.sideForTeamA
      : round.sideForTeamA === "attack"
        ? "defense"
        : "attack";
  // playerById: map playerId → thông tin người chơi (tra cứu cho sự kiện)
  const playerById = new Map(players.map((player) => [player.playerId, player]));
  // visibleEvents: sự kiện hiển thị (loại bỏ round_end, sort theo thời điểm)
  const visibleEvents = round.events
    .filter((event) => event.type !== "round_end")
    .sort((left, right) => left.timestampSeconds - right.timestampSeconds);
  // Loadout/credits trung bình 2 đội; fallback về tổng kinh tế nếu thiếu
  const teamALoadout =
    round.teamAAverageLoadout ?? round.teamAEconomy;
  const teamBLoadout =
    round.teamBAverageLoadout ?? round.teamBEconomy;
  const teamACredits = round.teamAAverageCredits ?? 0;
  const teamBCredits = round.teamBAverageCredits ?? 0;

  return (
    <View style={themedStyles.sectionBand}>
      <SectionHeading
        title={t("match_ui.round.label", { number: round.roundNumber })}
        subtitle={t("match_ui.round.selected_detail")}
      />
      <View style={themedStyles.roundSummaryGrid}>
        <View style={themedStyles.roundSummaryItem}>
          <Text style={themedStyles.statLabel}>{t("match_ui.round.winner")}</Text>
          <Text
            style={[
              themedStyles.statValue,
              {
                color:
                  round.winningTeam === "A"
                    ? themedMATCH_COLORS.teamA
                    : themedMATCH_COLORS.teamB,
              },
            ]}
          >
            {round.winningTeam}
          </Text>
        </View>
        <View style={themedStyles.roundSummaryItem}>
          <Text style={themedStyles.statLabel}>{t("match_ui.round.outcome")}</Text>
          <Text style={themedStyles.statValue} numberOfLines={1}>
            {t(`match_ui.outcomes.${round.outcome}`)}
          </Text>
        </View>
        <View style={themedStyles.roundSummaryItem}>
          <Text style={themedStyles.statLabel}>{t("match_ui.round.side")}</Text>
          <Text style={themedStyles.statValue}>{t(`match_ui.sides.${side}`)}</Text>
        </View>
        <View style={themedStyles.roundSummaryItem}>
          <Text style={themedStyles.statLabel}>{t("match_ui.round.duration")}</Text>
          <Text style={themedStyles.statValue}>{formatDuration(round.durationSeconds)}</Text>
        </View>
      </View>
      <View style={themedStyles.roundTimelineContainer}>
        {visibleEvents.length > 0 ? (
          <View style={themedStyles.eventList}>
            {visibleEvents.map((event) => (
              <RoundCombatEvent
                key={event.id}
                event={event}
                actor={playerById.get(event.actorPlayerId ?? "")}
                target={playerById.get(event.targetPlayerId ?? "")}
                objectiveLabel={
                  event.type === "plant"
                    ? t("match_ui.round.plant_spike")
                    : event.type === "defuse"
                      ? t("match_ui.round.defuse_spike")
                      : event.type
                }
              />
            ))}
          </View>
        ) : (
          <Text style={themedStyles.timelineEmptyText}>
            {t("match_ui.states.partial")}
          </Text>
        )}

        <View style={themedStyles.roundEconomySummary}>
          <Text style={themedStyles.roundEconomyLine}>
            <Text style={themedStyles.roundEconomyLabel}>
              {t("match_ui.economy.average_loadout")}:{" "}
            </Text>
            <Text style={themedStyles.teamAValue}>
              {numberFormatter.format(teamALoadout)}
            </Text>
            <Text style={themedStyles.economySeparator}> / </Text>
            <Text style={themedStyles.teamBValue}>
              {numberFormatter.format(teamBLoadout)}
            </Text>
          </Text>
          <Text style={themedStyles.roundEconomyLine}>
            <Text style={themedStyles.roundEconomyLabel}>
              {t("match_ui.economy.average_credits")}:{" "}
            </Text>
            <Text style={themedStyles.teamAValue}>
              {numberFormatter.format(teamACredits)}
            </Text>
            <Text style={themedStyles.economySeparator}> / </Text>
            <Text style={themedStyles.teamBValue}>
              {numberFormatter.format(teamBCredits)}
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * SideBlock – Khối chỉ số một bên (tấn công hoặc phòng ngự): dải màu cạnh,
 * tiêu đề và lưới 4 chỉ số (K, D, A, K/D).
 *
 * @param title – Tiêu đề khối (đã dịch i18n).
 * @param value – Dữ liệu chỉ số của bên đó.
 * @param tone – Màu dải cạnh (accentBlue cho defense, warning cho attack).
 * @returns View khối chỉ số có accent màu.
 */
const SideBlock = ({
  title,
  value,
  tone,
}: {
  title: string;
  value: PlayerSideStats["attack"];
  tone: string;
}) => {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const metrics = [
    [t("match_ui.scoreboard.kills"), formatMetric(value.kills)],
    [t("match_ui.scoreboard.deaths"), formatMetric(value.deaths)],
    [t("match_ui.scoreboard.assists"), formatMetric(value.assists)],
    ["K/D", formatMetric(value.kd, 2)],
  ] as const;
  return (
    <View style={themedStyles.sideBlock}>
      <View style={[themedStyles.sideAccent, { backgroundColor: tone }]} />
      <Text style={themedStyles.sideTitle}>{title}</Text>
      <View style={themedStyles.sideGrid}>
        {metrics.map(([label, metric]) => (
          <View key={label} style={themedStyles.sideMetric}>
            <Text style={themedStyles.statLabel}>{label}</Text>
            <Text style={themedStyles.statValue}>{metric}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

/**
 * SideStatsGrid – Section tổng hợp chỉ số theo bên cho người chơi đang chọn.
 * Chứa 2 SideBlock: phòng ngự (xanh) và tấn công (đỏ/vàng).
 *
 * @param stats – Chỉ số theo bên của người chơi.
 * @returns Section với tiêu đề và 2 khối bên.
 */
export function SideStatsGrid({ stats }: { stats: PlayerSideStats }) {
  const themedStyles = useThemeValue(styles);
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const { t } = useTranslation();
  return (
    <View style={themedStyles.sectionBand}>
      <SectionHeading
        title={t("match_ui.performance.all_rounds")}
        subtitle={t("match_ui.performance.round_hint")}
      />
      <SideBlock
        title={t("match_ui.sides.defense")}
        value={stats.defense}
        tone={themedMATCH_COLORS.accentBlue}
      />
      <SideBlock
        title={t("match_ui.sides.attack")}
        value={stats.attack}
        tone={themedMATCH_COLORS.warning}
      />
    </View>
  );
}

/**
 * OpponentBreakdownTable – Bảng đối đầu: số lần kill/chết và sát thương
 * gây ra/nhận vào với từng đối thủ của người chơi đang chọn.
 *
 * @param opponents – Danh sách breakdown theo đối thủ (kills, deaths, dmg).
 * @returns Section bảng đối đầu, hoặc text "partial" nếu rỗng.
 */
export function OpponentBreakdownTable({
  opponents,
}: {
  opponents: OpponentBreakdown[];
}) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const headers = [
    t("match_ui.scoreboard.kills"),
    t("match_ui.scoreboard.deaths"),
    t("match_ui.performance.damage_dealt"),
    t("match_ui.performance.damage_taken"),
  ];
  return (
    <View style={themedStyles.sectionBand}>
      <SectionHeading title={t("match_ui.performance.opponents")} />
      {opponents.length === 0 ? (
        <Text style={themedStyles.partialText}>{t("match_ui.states.partial")}</Text>
      ) : (
        <View style={themedStyles.opponentTable}>
          <View style={themedStyles.opponentHeader} accessibilityRole="header">
            {headers.map((header) => (
              <Text key={header} style={themedStyles.opponentHeaderCell} numberOfLines={2}>
                {header}
              </Text>
            ))}
            <Text style={[themedStyles.opponentHeaderCell, themedStyles.opponentNameHeader]}>
              {t("match_ui.performance.opponent")}
            </Text>
          </View>
          {opponents.map((opponent) => (
            <View key={opponent.opponentPlayerId} style={themedStyles.opponentRow}>
              <Text style={themedStyles.opponentMetric}>{opponent.killsAgainst}</Text>
              <Text style={themedStyles.opponentMetric}>{opponent.deathsAgainst}</Text>
              <Text style={themedStyles.opponentMetric}>{opponent.damageDealt}</Text>
              <Text style={themedStyles.opponentMetric}>{opponent.damageTaken}</Text>
              <View style={themedStyles.opponentIdentity}>
                <Text style={themedStyles.vsLabel}>vs</Text>
                <MatchImage
                  uri={opponent.opponentAgentIconUrl}
                  cacheId={opponent.opponentAgentIconUrl}
                  style={themedStyles.opponentIcon}
                  icon="account"
                  iconSize={16}
                />
                <Text style={themedStyles.opponentName} numberOfLines={1}>
                  {opponent.opponentAgentName}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/**
 * WeaponStatsTable – Bảng vũ khí: ảnh + tên, số kill và tổng sát thương
 * của từng vũ khí người chơi đã dùng trong trận; hàng xen kẽ nền khác nhau.
 *
 * @param weapons – Danh sách hiệu suất vũ khí.
 * @returns Section bảng vũ khí, hoặc text "partial" nếu rỗng.
 */
export function WeaponStatsTable({ weapons }: { weapons: WeaponPerformance[] }) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  return (
    <View style={themedStyles.sectionBand}>
      <SectionHeading title={t("match_ui.performance.weapons")} />
      <View style={themedStyles.weaponHeader} accessibilityRole="header">
        <Text style={themedStyles.weaponHeaderName}>{t("match_ui.performance.weapon")}</Text>
        <Text style={themedStyles.weaponHeaderMetric}>{t("match_ui.scoreboard.kills")}</Text>
        <Text style={themedStyles.weaponHeaderMetric}>{t("match_ui.performance.damage")}</Text>
      </View>
      {weapons.length === 0 ? (
        <Text style={themedStyles.partialText}>{t("match_ui.states.partial")}</Text>
      ) : (
        weapons.map((weapon, index) => (
          <View
            key={weapon.weaponId}
            style={[themedStyles.weaponRow, index % 2 === 1 && themedStyles.weaponRowAlternate]}
          >
            <View style={themedStyles.weaponIdentity}>
              <View style={themedStyles.weaponTextBlock}>
                <Text style={themedStyles.weaponName} numberOfLines={1}>
                  {weapon.weaponName}
                </Text>
              </View>
              <MatchImage
                uri={weapon.weaponImageUrl}
                cacheId={`weapon:${weapon.weaponId}:display-icon`}
                style={themedStyles.weaponImage}
                icon="weaponPistol"
                iconSize={20}
                contentFit="contain"
              />
            </View>
            <Text style={themedStyles.weaponMetric}>{weapon.kills}</Text>
            <Text style={themedStyles.weaponMetric}>{weapon.damage}</Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  sectionBand: {
    paddingVertical: MATCH_SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  sectionHeading: {
    paddingHorizontal: MATCH_SPACING.lg,
    marginBottom: MATCH_SPACING.md,
  },
  sectionTitle: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 18,
    fontWeight: "900",
  },
  sectionSubtitle: {
    marginTop: MATCH_SPACING.xs,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  roundSummaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: MATCH_SPACING.lg,
  },
  roundSummaryItem: {
    width: "50%",
    minHeight: 54,
    justifyContent: "center",
    paddingRight: MATCH_SPACING.sm,
  },
  statLabel: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 10,
    fontWeight: "700",
  },
  statValue: {
    marginTop: 2,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 16,
    fontWeight: "800",
  },
  roundTimelineContainer: {
    width: "100%",
    maxWidth: 453,
    alignSelf: "center",
    marginTop: MATCH_SPACING.sm,
    paddingHorizontal: 30,
  },
  eventList: {
    gap: 2,
  },
  combatEventRow: {
    borderRadius: Platform.OS === "web" ? 0 : MATCH_RADIUS.small,
    width: "100%",
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  eventRowTeamA: {
    backgroundColor: (theme.dark ? "#173326" : "#DFEBDC"),
  },
  eventRowTeamB: {
    backgroundColor: theme.COLORS.WARNING_SURFACE,
  },
  eventRowNeutral: {
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  eventAgent: {
    position: "relative",
    width: 42,
    height: 40,
    overflow: "hidden",
  },
  eventAgentImage: {
    width: 42,
    height: 40,
    borderRadius: Platform.OS === "web" ? 0 : MATCH_RADIUS.small,
  },
  leftTeamIndicator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 4,
  },
  rightTeamIndicator: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: 4,
  },
  teamAIndicator: {
    backgroundColor: theme.COLORS.SUCCESS,
  },
  teamBIndicator: {
    backgroundColor: theme.COLORS.WARNING,
  },
  neutralIndicator: {
    backgroundColor: theme.COLORS.TEXT_TERTIARY,
  },
  eventTime: {
    width: 50,
    paddingLeft: 7,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: "400",
  },
  eventWeaponCell: {
    flex: 1,
    minWidth: 54,
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  eventWeaponImage: {
    width: "100%",
    height: 24,
    transform: [{ scaleX: -1 }],
  },
  killDistance: {
    width: 48,
    paddingRight: 7,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: "400",
    textAlign: "right",
  },
  objectiveBody: {
    flex: 1,
    height: 40,
    flexDirection: "row",
    alignItems: "center",
  },
  objectiveIconCell: {
    width: 70,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  spikeEventImage: {
    width: 22,
    height: 36,
  },
  objectiveLabel: {
    flex: 1,
    paddingRight: 18,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: "400",
    textAlign: "right",
  },
  timelineEmptyText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 12,
  },
  roundEconomySummary: {
    marginTop: 14,
  },
  roundEconomyLine: {
    minHeight: 19,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textSecondary,
    fontSize: 14,
    lineHeight: 19,
  },
  roundEconomyLabel: {
    color: theme.COLORS.TEXT_TERTIARY,
    fontSize: 14,
    fontWeight: "400",
  },
  teamAValue: {
    color: theme.COLORS.SUCCESS,
    fontSize: 14,
    fontWeight: "500",
  },
  economySeparator: {
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 14,
  },
  teamBValue: {
    color: theme.COLORS.WARNING,
    fontSize: 14,
    fontWeight: "500",
  },
  sideBlock: {
    position: "relative",
    marginHorizontal: MATCH_SPACING.lg,
    marginTop: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.md,
    paddingVertical: MATCH_SPACING.md,
    borderRadius: MATCH_RADIUS.card,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
    overflow: "hidden",
  },
  sideAccent: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 4,
  },
  sideTitle: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 13,
    fontWeight: "800",
  },
  sideGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: MATCH_SPACING.sm,
  },
  sideMetric: {
    width: "25%",
    minWidth: 72,
    paddingVertical: MATCH_SPACING.xs,
  },
  opponentTable: {
    marginHorizontal: MATCH_SPACING.lg,
    borderWidth: 1,
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    borderRadius: MATCH_RADIUS.card,
    overflow: "hidden",
  },
  opponentHeader: {
    height: 40,
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamAHeader,
  },
  opponentHeaderCell: {
    width: 52,
    textAlignVertical: "center",
    textAlign: "center",
    color: theme.COLORS.ON_DARK_TEXT,
    fontSize: 10,
    fontWeight: "800",
    borderRightWidth: 1,
    borderRightColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  opponentNameHeader: {
    flex: 1,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamBHeader,
  },
  opponentRow: {
    height: 54,
    flexDirection: "row",
    alignItems: "stretch",
    borderTopWidth: 1,
    borderTopColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  opponentMetric: {
    width: 52,
    textAlignVertical: "center",
    textAlign: "center",
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 11,
    fontWeight: "800",
    borderRightWidth: 1,
    borderRightColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  opponentIdentity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: MATCH_SPACING.xs,
    paddingHorizontal: MATCH_SPACING.sm,
    backgroundColor: theme.COLORS.WARNING_SURFACE,
  },
  vsLabel: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 10,
    fontWeight: "700",
  },
  opponentIcon: {
    width: 32,
    height: 32,
    borderRadius: MATCH_RADIUS.medium,
  },
  opponentName: {
    flex: 1,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 11,
    fontWeight: "800",
  },
  weaponHeader: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: MATCH_SPACING.lg,
    paddingHorizontal: MATCH_SPACING.md,
    borderTopLeftRadius: MATCH_RADIUS.card,
    borderTopRightRadius: MATCH_RADIUS.card,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surfaceElevated,
  },
  weaponHeaderName: {
    flex: 1,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 10,
    fontWeight: "800",
  },
  weaponHeaderMetric: {
    width: 64,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "right",
  },
  weaponRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: MATCH_SPACING.lg,
    paddingHorizontal: MATCH_SPACING.md,
    borderTopWidth: 1,
    borderTopColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  weaponRowAlternate: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surfaceElevated,
  },
  weaponIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: MATCH_SPACING.sm,
  },
  weaponTextBlock: {
    width: 92,
  },
  weaponName: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 12,
    fontWeight: "800",
  },
  weaponImage: {
    flex: 1,
    height: 34,
  },
  weaponMetric: {
    width: 64,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
  },
  partialText: {
    marginHorizontal: MATCH_SPACING.lg,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 12,
  },
})));
