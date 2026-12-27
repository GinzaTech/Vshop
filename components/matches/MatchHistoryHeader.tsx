import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== MatchHistoryHeader.tsx =====
// Thanh điều hướng và nhận diện người chơi trong lịch sử đấu.
import React from "react";
import {
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import { MatchImage } from "~/components/matches/MatchImage";
import AppIcon from "~/components/ui/AppIcon";
import {
  MATCH_COLORS,
  MATCH_LAYOUT,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";

/**
 * MatchHistoryHeaderProps – Props của MatchHistoryHeader.
 *
 * @param playerName – Tên Riot ID của người chơi (rỗng → fallback i18n).
 * @param tagLine – Tag sau dấu # (bị bỏ qua nếu rỗng; "#..." tự strip).
 * @param avatarUrl – (tuỳ chọn) URL ảnh đại diện; thiếu → icon fallback.
 * @param rankIconUrl – (tuỳ chọn) URL icon rank; thiếu → ẩn khối rank.
 * @param onBack – Callback khi bấm nút quay lại.
 */
type MatchHistoryHeaderProps = {
  playerName: string;
  tagLine: string;
  avatarUrl?: string;
  rankIconUrl?: string;
  onBack: () => void;
};

function MatchHistoryHeaderComponent({
  playerName,
  tagLine,
  avatarUrl,
  rankIconUrl,
  onBack,
}: MatchHistoryHeaderProps) {
  const themedStyles = useThemeValue(styles);
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  const { t } = useTranslation();

  return (
    <View style={themedStyles.topBar}>
      <SignalPress
        accessibilityRole="button"
        accessibilityLabel={t("match_ui.actions.back")}
        onPress={onBack}
        hitSlop={8}
        style={({ pressed }) => [themedStyles.iconButton, pressed && themedStyles.iconButtonPressed]}
      >
        <AppIcon name="back" size={22} color={themedMATCH_COLORS.textPrimary} decorative />
      </SignalPress>
      <View style={themedStyles.identity}>
        <Text accessibilityRole="header" style={themedStyles.screenTitle}>{t("match_ui.history_title")}</Text>
        <Text style={themedStyles.playerName} numberOfLines={1}>
          {`${playerName || t("match_ui.player_fallback")}${tagLine ? `#${tagLine.replace(/^#/, "")}` : ""}`}
        </Text>
      </View>
      {rankIconUrl ? (
        <MatchImage uri={rankIconUrl} cacheId={`rank:${rankIconUrl}`}
          style={themedStyles.rankIcon} icon="shield" iconSize={18} contentFit="contain" />
      ) : null}
      <MatchImage uri={avatarUrl} cacheId={avatarUrl ? `profile-card:${avatarUrl}` : undefined}
        style={themedStyles.avatar} icon="account" iconSize={22} />
    </View>
  );
}

const styles = createThemeValue((theme) => StyleSheet.create({
  topBar: {
    paddingVertical: MATCH_SPACING.md, flexDirection: "row", alignItems: "center", gap: MATCH_SPACING.sm,
  },
  iconButton: {
    width: MATCH_LAYOUT.minTouchTarget, height: MATCH_LAYOUT.minTouchTarget,
    justifyContent: "center", alignItems: "center", borderRadius: MATCH_RADIUS.medium,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  iconButtonPressed: { backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).pressed },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  screenTitle: { fontSize: 20, fontWeight: "800", color: theme.COLORS.TEXT_PRIMARY },
  playerName: { fontSize: 13, fontWeight: "600", color: theme.COLORS.TEXT_SECONDARY },
  avatar: { width: 40, height: 40, borderRadius: MATCH_RADIUS.medium, overflow: "hidden" },
  rankIcon: { width: 30, height: 30 },
}));

export const MatchHistoryHeader = React.memo(MatchHistoryHeaderComponent);
