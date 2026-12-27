import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== ScoreboardTable.tsx =====
// Bảng tổng quan trận: cột người chơi cố định (agent, tên, marker đội) +
// vùng chỉ số cuộn ngang với nhiều cột sắp xếp được (ACS, K, D, K/D, ADR...).
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import { MatchImage } from "~/components/matches/MatchImage";
import AppIcon from "~/components/ui/AppIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import {
  MATCH_COLORS,
  MATCH_LAYOUT,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";
import type {
  ScoreboardColumn,
  ScoreboardPlayer,
  ScoreboardSortState,
} from "~/types/match-ui";
import {
  formatMetric,
  formatPercent,
  formatSigned,
} from "~/utils/match-ui";

/**
 * ScoreboardTableProps – Props của ScoreboardTable.
 *
 * @param players – Danh sách 10 người chơi trong trận (điểm số, agent, rank).
 * @param onSelectPlayer – Callback khi bấm một người chơi (mở tab hiệu suất).
 */
type ScoreboardTableProps = {
  players: ScoreboardPlayer[];
  onSelectPlayer: (playerId: string) => void;
};

/**
 * ColumnDefinition – Định nghĩa một cột chỉ số trong bảng.
 *
 * @property id – Định danh cột (khớp ScoreboardColumn).
 * @property label – Nhãn hiển thị trên header.
 * @property width – Độ rộng cột (px).
 * @property sortable – (tuỳ chọn) Cột có sắp xếp được không.
 */
type ColumnDefinition = {
  id: ScoreboardColumn;
  label: string;
  shortLabel?: string;
  width: number;
  sortable?: boolean;
};

/**
 * numericValue – Lấy giá trị thô của một cột cho người chơi (dùng so sánh).
 * @param player – Người chơi cần lấy giá trị.
 * @param column – Cột cần lấy.
 * @returns Số (đa số cột) hoặc chuỗi (cột rank); undefined nếu không có.
 */
const numericValue = (
  player: ScoreboardPlayer,
  column: ScoreboardColumn
): number | string | undefined => {
  if (column === "rank") return player.rank?.name;
  return player[column];
};

/**
 * sortPlayers – Sắp xếp danh sách người chơi theo trạng thái sort hiện tại.
 * Giá trị chuỗi so bằng localeCompare, số so bằng hiệu; undefined coi như
 * -Infinity (xuất hiện cuối). Không mutate mảng gốc.
 *
 * @param players – Danh sách gốc.
 * @param sort – Trạng thái sort { column, direction }.
 * @returns Mảng mới đã sắp xếp (hoặc nguyên bản nếu chưa chọn sort).
 */
const sortPlayers = (
  players: ScoreboardPlayer[],
  sort: ScoreboardSortState
) => {
  if (!sort.column || !sort.direction) return players;
  const direction = sort.direction === "asc" ? 1 : -1;
  return [...players].sort((left, right) => {
    const leftValue = numericValue(left, sort.column as ScoreboardColumn);
    const rightValue = numericValue(right, sort.column as ScoreboardColumn);
    if (leftValue === undefined && rightValue === undefined) return 0;
    if (leftValue === undefined) return 1;
    if (rightValue === undefined) return -1;
    if (typeof leftValue === "string" || typeof rightValue === "string") {
      return String(leftValue).localeCompare(String(rightValue)) * direction;
    }
    return (leftValue - rightValue) * direction;
  });
};

/**
 * cellText – Format nội dung text của một ô chỉ số theo loại cột.
 * @param player – Người chơi của ô này.
 * @param column – Cột cần format.
 * @returns Chuỗi đã format (signed, metric 2 số lẻ, percent, hoặc rỗng
 *          với cột rank).
 */
const cellText = (player: ScoreboardPlayer, column: ScoreboardColumn) => {
  if (column === "plusMinus" || column === "dda") {
    return formatSigned(player[column]);
  }
  if (column === "kd") return formatMetric(player.kd, 2);
  if (column === "kast" || column === "headshotPercent") {
    return formatPercent(player[column]);
  }
  if (column === "rank") return "";
  return formatMetric(player[column]);
};

/**
 * signedCellColor – Màu text cho ô có dấu (+/-, DDA): xanh khi dương,
 * đỏ khi âm, màu chữ thường khi 0/không hợp lệ.
 * @param value – Giá trị signed cần tô màu.
 * @returns Màu từ MATCH_COLORS.
 */
const signedCellColor = (value: number | undefined, colors: typeof MATCH_COLORS) => {
  if (!Number.isFinite(value) || value === 0) return colors.textPrimary;
  return Number(value) > 0 ? colors.win : colors.loss;
};

/**
 * ScoreboardStatsRow – Hàng chỉ số của một người chơi trong bảng (memo hoá).
 * Cột "rank" hiển thị icon rank, cột "trs" icon + số, còn lại là text format
 * (ô signed được tô màu theo dấu). Không side effect.
 *
 * @param player – Người chơi của hàng.
 * @param columns – Định nghĩa các cột (id, nhãn, độ rộng).
 * @returns View hàng chứa các ô chỉ số theo đúng thứ tự cột.
 */
const ScoreboardStatsRow = React.memo(function ScoreboardStatsRow({
  player,
  columns,
}: {
  player: ScoreboardPlayer;
  columns: ColumnDefinition[];
}) {
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const themedStyles = useScoreboardStyles();
  return (
    <View style={[themedStyles.statsRow, player.isCurrentUser && themedStyles.currentStatsRow]}>
      {columns.map((column) => {
        if (column.id === "rank") {
          return (
            <View key={column.id} style={[themedStyles.cell, { width: column.width }]}>
              <MatchImage
                uri={player.rank?.iconUrl}
                cacheId={
                  player.rank?.name
                    ? `scoreboard-rank:${player.rank.name}`
                    : undefined
                }
                style={themedStyles.rankIcon}
                icon="shield"
                iconSize={15}
                contentFit="contain"
              />
            </View>
          );
        }
        if (column.id === "trs") {
          return (
            <View key={column.id} style={[themedStyles.cell, { width: column.width }]}>
              {player.trsIconUrl ? (
                <MatchImage
                  uri={player.trsIconUrl}
                  cacheId={`trs:${player.trsIconUrl}`}
                  style={themedStyles.trsIcon}
                  icon="performance"
                  iconSize={12}
                  contentFit="contain"
                />
              ) : null}
              <Text style={themedStyles.cellText}>{formatMetric(player.trs)}</Text>
            </View>
          );
        }

        const isSigned = column.id === "plusMinus" || column.id === "dda";
        const rawValue = isSigned ? player[column.id] : undefined;
        return (
          <View key={column.id} style={[themedStyles.cell, { width: column.width }]}>
            <Text
              style={[
                themedStyles.cellText,
                isSigned && { color: signedCellColor(rawValue, themedMATCH_COLORS) },
              ]}
              numberOfLines={1}
            >
              {cellText(player, column.id)}
            </Text>
          </View>
        );
      })}
    </View>
  );
});

/**
 * ScoreboardTable – Bảng tổng quan chính (memo hoá).
 * Cấu trúc 2 vùng: cột trái cố định (header + header đội A/B + hàng người
 * chơi bấm được) và ScrollView ngang chứa header cột sắp xếp được + các hàng
 * chỉ số. Sort 3 trạng thái: desc → asc → bỏ sắp xếp. Màn hẹp (<=380px)
 * thu hẹp cột người chơi. Không side effect.
 *
 * @param players – Danh sách người chơi (xem ScoreboardTableProps).
 * @param onSelectPlayer – Callback khi bấm người chơi.
 * @returns Section bảng scoreboard hoặc trạng thái rỗng khi không có players.
 */
export const ScoreboardTable = React.memo(function ScoreboardTable({
  players,
  onSelectPlayer,
}: ScoreboardTableProps) {
  const themedStyles = useScoreboardStyles();
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const { t } = useTranslation();
  const { width, fontScale = 1 } = useAppWindowDimensions();
  // playerColumnWidth: độ rộng cột người chơi, thu hẹp trên màn hình nhỏ
  const playerColumnWidth = Math.max(132, Math.min(174, Math.round(width * 0.43)));
  const statWidth = Math.max(MATCH_LAYOUT.minTouchTarget, Math.floor((width - playerColumnWidth - 8) / 4));
  const me = players.find(player => player.isCurrentUser);
  // sort: trạng thái sắp xếp hiện tại { column, direction }
  const [sort, setSort] = React.useState<ScoreboardSortState>({
    column: null,
    direction: null,
  });
  // columns: định nghĩa các cột chỉ số (nhãn i18n, độ rộng, sortable)
  const columns = React.useMemo<ColumnDefinition[]>(
    () => ([
      { id: "acs", label: "ACS", width: statWidth + 8, sortable: true },
      { id: "kills", label: t("match_ui.scoreboard.kills"), shortLabel: "K", width: statWidth, sortable: true },
      { id: "deaths", label: t("match_ui.scoreboard.deaths"), shortLabel: "D", width: statWidth, sortable: true },
      { id: "assists", label: t("match_ui.scoreboard.assists"), shortLabel: "A", width: statWidth, sortable: true },
      { id: "kd", label: "K/D", width: 62, sortable: true },
      { id: "plusMinus", label: "+/-", width: 58 },
      { id: "adr", label: "ADR", width: 64, sortable: true },
      { id: "dda", label: "DDA", width: 64 },
      { id: "kast", label: "KAST", width: 72 },
      { id: "headshotPercent", label: "HS%", width: 68 },
      { id: "firstKills", label: "FK", width: 56 },
      { id: "firstDeaths", label: "FD", width: 56 },
      { id: "multiKills", label: "MK", width: 58 },
      { id: "economyRating", label: "Econ", width: 72 },
      { id: "rank", label: t("match_ui.scoreboard.rank"), width: 72 },
      { id: "trs", label: "TRS", width: 72 },
    ] satisfies ColumnDefinition[]).map(column => ({ ...column, width: Math.ceil(column.width * Math.max(1, fontScale)) })),
    [t, fontScale, statWidth]
  );
  // totalStatsWidth: tổng độ rộng các cột chỉ số (đặt width cho vùng cuộn)
  const totalStatsWidth = columns.reduce((total, column) => total + column.width, 0);
  // teamAPlayers/teamBPlayers: người chơi chia theo đội + đã sort theo sort
  const teamAPlayers = React.useMemo(
    () => sortPlayers(players.filter((player) => player.team === "A"), sort),
    [players, sort]
  );
  const teamBPlayers = React.useMemo(
    () => sortPlayers(players.filter((player) => player.team === "B"), sort),
    [players, sort]
  );

  const teams = me?.team === "B" ? ["B", "A"] as const : ["A", "B"] as const;
  const roster = { A: teamAPlayers, B: teamBPlayers };

  // cycleSort: chuyển trạng thái sort của một cột: desc → asc → bỏ sort
  const cycleSort = (column: ScoreboardColumn) => {
    setSort((current) => {
      if (current.column !== column || current.direction === null) {
        return { column, direction: "desc" };
      }
      if (current.direction === "desc") return { column, direction: "asc" };
      return { column: null, direction: null };
    });
  };

  // renderFixedPlayer: hàng người chơi trong cột cố định trái
  // (marker đội, avatar agent, tên + agent, tick account hiện tại)
  const renderFixedPlayer = (player: ScoreboardPlayer) => (
    <SignalPress
      key={player.playerId}
      accessibilityRole="button"
      accessibilityLabel={`${player.playerName}, ${player.agent.name}`}
      accessibilityHint={t("match_ui.tabs.performance")}
      onPress={() => onSelectPlayer(player.playerId)}
      style={({ pressed }) => [
        themedStyles.fixedPlayerRow,
        player.isCurrentUser && themedStyles.currentFixedRow,
        pressed && themedStyles.playerPressed,
      ]}
    >
      <View
        style={[
          themedStyles.teamMarker,
          {
            backgroundColor:
              player.team === "A" ? themedMATCH_COLORS.teamA : themedMATCH_COLORS.teamB,
          },
        ]}
      />
      <MatchImage
        uri={player.agent.iconUrl}
        cacheId={player.agent.iconUrl}
        style={themedStyles.agentIcon}
        icon="account"
        iconSize={18}
      />
      <View style={themedStyles.playerIdentity}>
        <Text style={themedStyles.playerName} numberOfLines={1}>
          {player.playerName}
        </Text>
        <Text style={themedStyles.agentName} numberOfLines={1}>
          {player.agent.name}
        </Text>
      </View>
      {player.isCurrentUser ? (
        <AppIcon
          name="accountSynced"
          size={15}
          color={themedMATCH_COLORS.tabIndicator}
          decorative
        />
      ) : null}
    </SignalPress>
  );

  // renderTeamHeader: header đội (A/B) của cột cố định trái
  const renderTeamHeader = (team: "A" | "B") => (
    <View
      style={[
        themedStyles.fixedTeamHeader,
        team === "A" ? themedStyles.teamAHeader : themedStyles.teamBHeader,
      ]}
    >
      <Text style={themedStyles.teamHeaderText}>
        {me ? `${t(team === me.team ? "match_ui.teams.own" : "match_ui.teams.opponent")} · ${team}`
          : t(team === "A" ? "match_ui.teams.team_a" : "match_ui.teams.team_b")}
      </Text>
    </View>
  );

  // Use the same order and column widths as the player rows. Never show a
  // zero total for a side with no roster in a partial match response.
  const renderStatsTeamHeader = (team: "A" | "B") => {
    const side = roster[team];
    return (
      <View style={[themedStyles.statsTeamHeader, { width: totalStatsWidth },
        team === "A" ? themedStyles.teamAHeader : themedStyles.teamBHeader]}>
        {side.length > 0 && (["acs", "kills", "deaths", "assists"] as const).map((stat, index) => {
          const total = side.reduce((sum, player) => sum + player[stat], 0);
          return (
            <Text key={stat} style={[themedStyles.statsTeamHeaderText, { width: columns[index].width }]}>
              {formatMetric(stat === "acs" ? Math.round(total / side.length) : total)}
            </Text>
          );
        })}
      </View>
    );
  };

  if (players.length === 0) {
    return (
      <View style={themedStyles.empty}>
        <Text style={themedStyles.emptyText}>{t("match_ui.states.partial")}</Text>
      </View>
    );
  }

  return (
    <View style={themedStyles.section}>
      {me && (
        <SignalPress testID="match-my-performance" accessibilityRole="button"
          accessibilityHint={t("match_ui.scoreboard.my_performance")}
          onPress={() => onSelectPlayer(me.playerId)}
          style={({ pressed }) => [themedStyles.personal, pressed && themedStyles.playerPressed]}>
          <View style={themedStyles.personalPlayer}>
            <MatchImage uri={me.agent.iconUrl} cacheId={me.agent.iconUrl}
              style={themedStyles.agentIcon} icon="account" iconSize={18} />
            <Text style={themedStyles.personalTitle} numberOfLines={1}>{t("match_ui.scoreboard.you")} · {me.agent.name}</Text>
            <Text style={themedStyles.shortcut}>{t("match_ui.tabs.performance")}</Text>
            <AppIcon name="chevronRight" size={17} color={themedMATCH_COLORS.tabIndicator} decorative />
          </View>
          <View style={themedStyles.personalStats}>
            {[
              [t("match_ui.metrics.kda"), `${me.kills} / ${me.deaths} / ${me.assists}`],
              ["ACS", formatMetric(me.acs)], ["ADR", formatMetric(me.adr)], ["HS%", formatPercent(me.headshotPercent)],
            ].map(([label, value]) => (
              <View key={label} style={themedStyles.metric}>
                <Text style={themedStyles.caption}>{label}</Text>
                <Text style={themedStyles.value}>{value}</Text>
              </View>
            ))}
          </View>
        </SignalPress>
      )}
      <Text style={themedStyles.scrollHint}>{t("match_ui.scoreboard.explore")}</Text>
      <View style={themedStyles.table}>
        <View style={[themedStyles.fixedColumn, { width: playerColumnWidth }]}>
          <View style={themedStyles.fixedHeader} accessibilityRole="header">
            <Text style={themedStyles.fixedHeaderText}>{t("match_ui.scoreboard.player")}</Text>
          </View>
          {teams.map(team => <React.Fragment key={team}>
            {renderTeamHeader(team)}
            {roster[team].map(renderFixedPlayer)}
          </React.Fragment>)}
        </View>

        <ScrollView
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator
          style={themedStyles.statsScroll}
        >
          <View style={{ width: totalStatsWidth }}>
            <View style={themedStyles.statsHeader} accessibilityRole="header">
              {columns.map((column) => {
                const active = sort.column === column.id && sort.direction;
                const sortDirectionLabel = active
                  ? sort.direction === "asc"
                    ? t("match_ui.scoreboard.sort_ascending", {
                        defaultValue: "Ascending",
                      })
                    : t("match_ui.scoreboard.sort_descending", {
                        defaultValue: "Descending",
                      })
                  : undefined;
                return (
                  <SignalPress
                    key={column.id}
                    accessibilityRole={column.sortable ? "button" : "text"}
                    accessibilityLabel={
                      column.sortable
                        ? `${t("match_ui.scoreboard.sort_by")} ${column.label}`
                        : column.label
                    }
                    accessibilityState={{
                      disabled: !column.sortable,
                      selected: Boolean(active),
                    }}
                    accessibilityValue={
                      sortDirectionLabel ? { text: sortDirectionLabel } : undefined
                    }
                    testID={
                      column.sortable
                        ? `match-detail-sort-${column.id}`
                        : undefined
                    }
                    disabled={!column.sortable}
                    onPress={() => cycleSort(column.id)}
                    style={({ pressed }) => [
                      themedStyles.headerCell,
                      { width: column.width },
                      active && themedStyles.headerCellActive,
                      pressed && themedStyles.headerCellPressed,
                    ]}
                  >
                    <Text
                      style={[
                        themedStyles.headerCellText,
                        active && themedStyles.headerCellTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {column.shortLabel ?? column.label}
                    </Text>
                    {active ? (
                      <AppIcon
                        name={
                          sort.direction === "desc"
                            ? "sortDescending"
                            : "sortAscending"
                        }
                        size={12}
                        color={themedMATCH_COLORS.tabIndicator}
                        decorative
                      />
                    ) : null}
                  </SignalPress>
                );
              })}
            </View>
            {teams.map(team => <React.Fragment key={team}>
              {renderStatsTeamHeader(team)}
              {roster[team].map(player => (
                <ScoreboardStatsRow key={player.playerId} player={player} columns={columns} />
              ))}
            </React.Fragment>)}
          </View>
        </ScrollView>
      </View>
    </View>
  );
});

const styles = createThemeValue((theme) => (StyleSheet.create({
  section: { paddingTop: MATCH_SPACING.md, paddingBottom: MATCH_SPACING.sm },
  personal: {
    marginHorizontal: MATCH_SPACING.lg, paddingHorizontal: MATCH_SPACING.md, paddingVertical: MATCH_SPACING.sm,
    backgroundColor: theme.COLORS.SURFACE, borderColor: theme.COLORS.BORDER, borderRadius: MATCH_RADIUS.card, borderWidth: 1,
    gap: MATCH_SPACING.sm, marginBottom: MATCH_SPACING.md,
  },
  personalPlayer: { flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.xs },
  personalTitle: { color: theme.COLORS.TEXT_PRIMARY, fontSize: 15, fontWeight: "800", flex: 1 },
  shortcut: { fontSize: 13, color: theme.COLORS.SIGNAL_TEXT, fontWeight: "700", maxWidth: "48%" },
  personalStats: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: MATCH_SPACING.sm },
  metric: { gap: 2 },
  caption: { color: theme.COLORS.TEXT_SECONDARY, fontSize: 11, fontWeight: "600" },
  value: { color: theme.COLORS.TEXT_PRIMARY, fontWeight: "800", fontSize: 16, fontVariant: ["tabular-nums"] },
  scrollHint: { paddingHorizontal: MATCH_SPACING.lg, marginBottom: MATCH_SPACING.sm, fontSize: 12, color: theme.COLORS.TEXT_SECONDARY },
  table: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  fixedColumn: {
    zIndex: 2,
    borderRightWidth: 1,
    borderRightColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  fixedHeader: {
    height: MATCH_LAYOUT.scoreboardHeaderHeight,
    justifyContent: "center",
    paddingHorizontal: MATCH_SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surfaceElevated,
  },
  fixedHeaderText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textSecondary,
    fontSize: 12,
    fontWeight: "800",
  },
  fixedTeamHeader: {
    height: MATCH_LAYOUT.scoreboardTeamHeight,
    justifyContent: "center",
    paddingHorizontal: MATCH_SPACING.md,
  },
  teamAHeader: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamAHeader,
  },
  teamBHeader: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamBHeader,
  },
  teamHeaderText: {
    color: theme.COLORS.ON_DARK_TEXT,
    fontSize: 13,
    fontWeight: "900",
  },
  fixedPlayerRow: {
    height: MATCH_LAYOUT.scoreboardRowHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  currentFixedRow: {
    backgroundColor: theme.COLORS.SELECTED,
  },
  playerPressed: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).pressed,
  },
  teamMarker: {
    width: 3,
    height: 30,
    borderRadius: 2,
  },
  agentIcon: {
    width: 34,
    height: 34,
    borderRadius: MATCH_RADIUS.medium,
  },
  playerIdentity: {
    flex: 1,
    minWidth: 0,
  },
  playerName: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 12,
    fontWeight: "800",
  },
  agentName: {
    marginTop: 2,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 12,
  },
  statsScroll: {
    flex: 1,
  },
  statsHeader: {
    height: MATCH_LAYOUT.scoreboardHeaderHeight,
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surfaceElevated,
  },
  headerCell: {
    height: MATCH_LAYOUT.scoreboardHeaderHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRightWidth: 1,
    borderRightColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  headerCellActive: {
    backgroundColor: theme.COLORS.SELECTED,
  },
  headerCellPressed: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).pressed,
  },
  headerCellText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  headerCellTextActive: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).tabIndicator,
  },
  statsTeamHeader: {
    height: MATCH_LAYOUT.scoreboardTeamHeight,
    flexDirection: "row",
    alignItems: "center",
  },
  statsTeamHeaderText: {
    textAlign: "center",
    color: theme.COLORS.ON_DARK_TEXT,
    fontSize: 12,
    fontWeight: "700",
  },
  statsRow: {
    height: MATCH_LAYOUT.scoreboardRowHeight,
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  currentStatsRow: {
    backgroundColor: theme.COLORS.SELECTED,
  },
  cell: {
    height: MATCH_LAYOUT.scoreboardRowHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderRightWidth: 1,
    borderRightColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
  },
  cellText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  rankIcon: {
    width: 25,
    height: 25,
  },
  trsIcon: {
    width: 18,
    height: 18,
  },
  empty: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textMuted,
    fontSize: 13,
  },
})));

// Scale the frozen and scrollable sides together to keep player rows aligned.
function useScoreboardStyles() {
  const base = useThemeValue(styles);
  const { fontScale = 1 } = useAppWindowDimensions();
  return React.useMemo(() => {
    if (fontScale <= 1) return base;
    const row = { height: Math.ceil(MATCH_LAYOUT.scoreboardRowHeight * fontScale) };
    const header = { height: Math.ceil(MATCH_LAYOUT.scoreboardHeaderHeight * fontScale) };
    const team = { height: Math.ceil(MATCH_LAYOUT.scoreboardTeamHeight * fontScale) };
    return {
      ...base,
      fixedPlayerRow: [base.fixedPlayerRow, row],
      statsRow: [base.statsRow, row],
      cell: [base.cell, row],
      fixedHeader: [base.fixedHeader, header],
      statsHeader: [base.statsHeader, header],
      headerCell: [base.headerCell, header],
      fixedTeamHeader: [base.fixedTeamHeader, team],
      statsTeamHeader: [base.statsTeamHeader, team],
    };
  }, [base, fontScale]);
}
