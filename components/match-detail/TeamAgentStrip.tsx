import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== TeamAgentStrip.tsx =====
// Dải ngang avatar agent của cả 2 đội trong tab Performance; bấm để chọn
// người chơi xem hiệu suất. Đội A/B phân biệt màu viền, tài khoản hiện tại
// có thêm shadow.
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { MatchImage } from "~/components/matches/MatchImage";
import {
  MATCH_COLORS,
  MATCH_LAYOUT,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";
import type { MatchPlayerRef } from "~/types/match-ui";

/**
 * TeamAgentStripProps – Props của TeamAgentStrip.
 *
 * @param players – Danh sách người chơi 2 đội (id, tên, agent, đội, isCurrentUser).
 * @param selectedPlayerId – UUID người chơi đang được chọn.
 * @param onSelectPlayer – Callback khi bấm chọn một người chơi.
 */
type TeamAgentStripProps = {
  players: MatchPlayerRef[];
  selectedPlayerId: string;
  onSelectPlayer: (playerId: string) => void;
};

/**
 * TeamAgentStrip – ScrollView ngang các avatar agent bấm được (memo hoá).
 * Mỗi avatar: viền màu theo đội, viền sáng khi selected, glow cho user hiện
 * tại. Thuần presentational, không side effect.
 *
 * @param players – Danh sách người chơi (xem TeamAgentStripProps).
 * @param selectedPlayerId – Người chơi đang chọn.
 * @param onSelectPlayer – Callback chọn người chơi.
 * @returns ScrollView ngang chứa avatar các người chơi.
 */
export const TeamAgentStrip = React.memo(function TeamAgentStrip({
  players,
  selectedPlayerId,
  onSelectPlayer,
}: TeamAgentStripProps) {
  const themedStyles = useThemeValue(styles);
  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      directionalLockEnabled
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={themedStyles.content}
    >
      {players.map((player) => {
        const selected = player.playerId === selectedPlayerId;
        return (
          <SignalPress
            key={player.playerId}
            accessibilityRole="button"
            accessibilityLabel={`${player.playerName}, ${player.agentName}`}
            accessibilityState={{ selected }}
            onPress={() => onSelectPlayer(player.playerId)}
            style={({ pressed }) => [
              themedStyles.target,
              pressed && themedStyles.targetPressed,
            ]}
          >
            <View
              style={[
                themedStyles.agentShell,
                player.team === "A" ? themedStyles.teamA : themedStyles.teamB,
                selected && themedStyles.selected,
                player.isCurrentUser && themedStyles.currentUser,
              ]}
            >
              <MatchImage
                uri={player.agentIconUrl}
                cacheId={player.agentIconUrl}
                style={themedStyles.agentImage}
                icon="account"
                iconSize={22}
              />
            </View>
          </SignalPress>
        );
      })}
    </ScrollView>
  );
});

const styles = createThemeValue((theme) => (StyleSheet.create({
  content: {
    gap: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.lg,
    paddingVertical: MATCH_SPACING.md,
  },
  target: {
    width: 56,
    height: MATCH_LAYOUT.minTouchTarget + 12,
    alignItems: "center",
    justifyContent: "center",
  },
  targetPressed: {
    opacity: 0.72,
  },
  agentShell: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: MATCH_RADIUS.medium,
    borderWidth: 2,
    overflow: "hidden",
  },
  teamA: {
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamAHeader,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamAHeader,
  },
  teamB: {
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamBHeader,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamBHeader,
  },
  selected: {
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
  },
  currentUser: {
    shadowColor: resolveThemeValue(MATCH_COLORS, theme.mode).teamA,
    shadowOpacity: 0.9,
    shadowRadius: 5,
    elevation: 4,
  },
  agentImage: {
    width: 46,
    height: 46,
  },
})));
