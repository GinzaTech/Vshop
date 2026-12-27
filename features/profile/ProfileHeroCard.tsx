import { SignalPress } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
// ===== ProfileHeroCard.tsx – Hero biến hình giữa hồ sơ trang bị và thông tin =====
// Hai trạng thái dùng chung một bề mặt: nội dung trang bị tách/mờ khi card co,
// sau đó nội dung hồ sơ ngang xuất hiện. Chiều quay về chạy ngược tự nhiên.

import React from "react";
import { LayoutChangeEvent, Text, View } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useTranslation } from "~/hooks/useAppTranslation";

import CurrencyIcon from "~/components/CurrencyIcon";
import type { IdentityDetails } from "~/components/GalleryProfile";
import { CompactPlayerProfileCard } from "~/components/profile/CompactPlayerProfileCard";
import RankSplitGroup, {
  type RankSplitContentMode,
  type RankSplitStat,
} from "~/components/profile/RankSplitGroup";
import TypewriterSwapText from "~/components/profile/TypewriterSwapText";
import AppIcon from "~/components/ui/AppIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";

import { styles } from "~/features/profile/profile-screen.styles";
import {
  PROFILE_HERO_COMPACT_HEIGHT,
  PROFILE_HERO_EXPANDED_FALLBACK_HEIGHT,
} from "~/features/profile/profile-transition";
import type { CompetitiveRankSummary } from "~/utils/profile-cache";

type BalanceStat = {
  icon: "vp" | "rad" | "kc";
  key: string;
  label: string;
  value: number;
};

type ProfileHeroCardProps = {
  accountLevel: number;
  actRankSummaryStats: {
    left: [RankSplitStat, RankSplitStat];
    right: [RankSplitStat, RankSplitStat];
  };
  competitiveRank: CompetitiveRankSummary | null;
  expandedHeroHeight: SharedValue<number>;
  hasAuth: boolean;
  heroModeProgress: SharedValue<number>;
  identityDetails: IdentityDetails | null;
  isPlayerInfoMode: boolean;
  name: string;
  onRegionPress: () => void;
  onToggleMode: () => void;
  pageModeProgress: SharedValue<number>;
  profileModeTransitioning: boolean;
  profileStats: BalanceStat[];
  rankSplitContentMode: RankSplitContentMode;
  rankSplitProgress: SharedValue<number>;
  regionLabel: string;
  statsVisibilityProgress: SharedValue<number>;
  synced: boolean;
  tagLine: string;
};

/**
 * ProfileHeroCard – Bề mặt hero dùng chung cho hai chế độ Profile.
 * Mọi biến đổi hình học và opacity chạy bằng shared values trên UI thread.
 */
export function ProfileHeroCard({
  accountLevel,
  actRankSummaryStats,
  competitiveRank,
  expandedHeroHeight,
  hasAuth,
  heroModeProgress,
  identityDetails,
  isPlayerInfoMode,
  name,
  onRegionPress,
  onToggleMode,
  pageModeProgress,
  profileModeTransitioning,
  profileStats,
  rankSplitContentMode,
  rankSplitProgress,
  regionLabel,
  statsVisibilityProgress,
  synced,
  tagLine,
}: ProfileHeroCardProps) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const { width, fontScale } = useAppWindowDimensions();
  const statRowHeight = Math.max(72, Math.ceil(72 * fontScale));
  const equipmentModeLabel = t("profile_page.hero_badge");
  const infoModeLabel = t("profile_page.player_info");
  const modeLabelReserve = themedStyles.heroModeLabelEquipmentSlot.paddingLeft + themedStyles.heroModeLabelEquipmentSlot.paddingRight;
  // Keep both localized labels on one line while reserving the moving thumb.
  const localizedModeWidth = Math.max(equipmentModeLabel.length, infoModeLabel.length) * themedStyles.heroModeLabel.fontSize * Math.max(1, fontScale) * 0.52 + modeLabelReserve;
  const modeWidth = Math.min(
    Math.max(48, width - 64),
    Math.ceil(Math.max(themedStyles.heroModeToggle.width * Math.max(1, Math.min(fontScale, 1.25)), localizedModeWidth)),
  );
  const modeVisualHeight = Math.max(themedStyles.heroModeSurface.height, Math.ceil(themedStyles.heroModeLabel.lineHeight * fontScale + 10));
  const modeHeight = Math.max(themedStyles.heroModeToggle.height, modeVisualHeight);
  const regionTextMinWidth = Math.ceil(regionLabel.length * themedStyles.heroRegionText.fontSize * 0.8 * Math.max(1, fontScale)) + 3;
  const [heroLayoutHeight, setHeroLayoutHeight] = React.useState(
    PROFILE_HERO_EXPANDED_FALLBACK_HEIGHT
  );

  const handleExpandedHeroLayout = React.useCallback(
    (event: LayoutChangeEvent) => {
      const measuredHeight = event.nativeEvent.layout.height;
      if (measuredHeight > PROFILE_HERO_COMPACT_HEIGHT) {
        expandedHeroHeight.value = measuredHeight;
        setHeroLayoutHeight((current) =>
          Math.abs(current - measuredHeight) > 0.5 ? measuredHeight : current
        );
      }
    },
    [expandedHeroHeight]
  );

  const expandedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      pageModeProgress.value,
      [0, 0.12, 0.66, 1],
      [1, 1, 0, 0]
    ),
    transform: [
      { translateY: interpolate(pageModeProgress.value, [0, 1], [0, -8]) },
    ],
  }));
  const compactStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      pageModeProgress.value,
      [0, 0.5, 0.72, 1],
      [0, 0, 0.45, 1]
    ),
    transform: [
      { translateY: interpolate(pageModeProgress.value, [0, 1], [8, 0]) },
    ],
  }));
  const leftStatSplitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(pageModeProgress.value, [0, 1], [0, -36]) },
    ],
  }));
  const centerStatSplitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(pageModeProgress.value, [0, 1], [0, -4]) },
    ],
  }));
  const rightStatSplitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(pageModeProgress.value, [0, 1], [0, 36]) },
    ],
  }));
  const leftRankSplitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(pageModeProgress.value, [0, 1], [0, -48]) },
    ],
  }));
  const rightRankSplitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(pageModeProgress.value, [0, 1], [0, 48]) },
    ],
  }));
  const modeToggleStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      heroModeProgress.value,
      [0, 1],
      [designTheme.COLORS.SURFACE_MUTED, designTheme.COLORS.SELECTED]
    ),
  }));
  const modeThumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(heroModeProgress.value, [0, 1], [0, modeWidth - 2 * themedStyles.heroModeThumb.left - themedStyles.heroModeThumb.width]) },
    ],
  }));
  const modeLabelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      heroModeProgress.value,
      [0, 1],
      [designTheme.COLORS.SUCCESS, designTheme.COLORS.ON_SELECTED]
    ),
  }));
  const balanceStatsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(heroModeProgress.value, [0, 0.46, 1], [1, 0, 0]),
    transform: [
      { translateX: interpolate(heroModeProgress.value, [0, 1], [0, -5]) },
    ],
  }));
  const playerStatsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(heroModeProgress.value, [0, 0.54, 1], [0, 0, 1]),
    transform: [
      { translateX: interpolate(heroModeProgress.value, [0, 1], [5, 0]) },
    ],
  }));
  const statsVisibilityStyle = useAnimatedStyle(() => ({
    height: interpolate(statsVisibilityProgress.value, [0, 1], [0, statRowHeight]),
    marginTop: interpolate(statsVisibilityProgress.value, [0, 1], [0, 12]),
    opacity: statsVisibilityProgress.value,
    overflow: "hidden" as const,
  }));

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[themedStyles.heroCard, { height: heroLayoutHeight }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[themedStyles.heroSurface, themedStyles.heroExpandedSurface, expandedStyle]}
      />
      <Animated.View
        pointerEvents="none"
        style={[themedStyles.heroSurface, themedStyles.heroCompactSurface, compactStyle]}
      />
      <Animated.View
        accessibilityElementsHidden={isPlayerInfoMode}
        importantForAccessibility={
          isPlayerInfoMode ? "no-hide-descendants" : "auto"
        }
        onLayout={handleExpandedHeroLayout}
        pointerEvents={isPlayerInfoMode ? "none" : "auto"}
        style={[themedStyles.heroExpandedLayer, expandedStyle]}
      >
        <View style={themedStyles.heroTopRow}>
          <Animated.View style={[themedStyles.heroModeToggle, { width: modeWidth, height: modeHeight }]}>
            <SignalPress
              accessibilityHint={t("profile_page.switch_info_hint")}
              accessibilityLabel={t("profile_page.player_info")}
              accessibilityRole="button"
              accessibilityState={{
                selected: isPlayerInfoMode,
                disabled: profileModeTransitioning,
                busy: profileModeTransitioning,
              }}
              disabled={profileModeTransitioning}
              onPress={onToggleMode}
              style={({ pressed }) => [
                themedStyles.heroModePressTarget,
                pressed && !profileModeTransitioning && themedStyles.heroModePressed,
              ]}
            >
              <Animated.View
                pointerEvents="none"
                testID="profile-mode-pill-surface"
                style={[
                  themedStyles.heroModeSurface,
                  { height: modeVisualHeight, top: (modeHeight - modeVisualHeight) / 2 },
                  modeToggleStyle,
                ]}
              />
              <Animated.View
                pointerEvents="none"
                style={[themedStyles.heroModeThumb, { top: (modeHeight - themedStyles.heroModeThumb.height) / 2 }, modeThumbStyle]}
              >
                <AppIcon
                  color={isPlayerInfoMode ? designTheme.COLORS.SIGNAL_TEXT : designTheme.COLORS.SUCCESS}
                  decorative
                  name={
                    isPlayerInfoMode
                      ? "playerStats"
                      : "equipmentProfile"
                  }
                  size={14}
                />
              </Animated.View>
              <View pointerEvents="none" style={[
                themedStyles.heroModeLabelViewport,
                isPlayerInfoMode ? themedStyles.heroModeLabelInfoSlot : themedStyles.heroModeLabelEquipmentSlot,
              ]}>
                <TypewriterSwapText
                  animate={!profileModeTransitioning}
                  charactersPerStep={1}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={[themedStyles.heroModeLabel, modeLabelStyle]}
                  text={
                    isPlayerInfoMode
                      ? infoModeLabel
                      : equipmentModeLabel
                  }
                />
              </View>
            </SignalPress>
          </Animated.View>
          <SignalPress
            accessibilityLabel={regionLabel}
            accessibilityRole="button"
            onPress={onRegionPress}
            style={({ pressed }) => [
              themedStyles.heroRegionPill,
              pressed && themedStyles.heroModePressed,
            ]}
          >
            <View style={themedStyles.heroRegionSurface}>
              <AppIcon
                color={designTheme.COLORS.TEXT_SECONDARY}
                decorative
                name="region"
                size={13}
              />
              <Text numberOfLines={1} style={[themedStyles.heroRegionText, { minWidth: regionTextMinWidth }]}>{regionLabel}</Text>
            </View>
          </SignalPress>
        </View>

        <View style={themedStyles.heroNameRow}>
          <Text style={themedStyles.heroTitle}>
            {name}
          </Text>
          {tagLine ? (
            <View style={themedStyles.heroTagPill}>
              <Text numberOfLines={1} style={themedStyles.heroTagText}>#{tagLine}</Text>
            </View>
          ) : null}
        </View>
        <View style={themedStyles.heroMetaRow}>
          <View style={themedStyles.heroMetaPill}>
            <AppIcon
              color={designTheme.COLORS.TEXT_SECONDARY}
              decorative
              name="rank"
              size={13}
            />
            <Text style={themedStyles.heroMetaText}>
              {t("profile_page.level", { level: accountLevel })}
            </Text>
          </View>
          <View style={themedStyles.heroMetaPill}>
            <AppIcon
              color={hasAuth ? designTheme.COLORS.SUCCESS : designTheme.COLORS.WARNING}
              decorative
              name={hasAuth ? "accountSynced" : "accountWarning"}
              size={13}
            />
            <Text style={themedStyles.heroMetaText}>
              {hasAuth
                ? t("profile_page.account_synced")
                : t("profile_page.sign_in_required")}
            </Text>
          </View>
        </View>

        <Animated.View
          style={[themedStyles.heroStatsViewport, statsVisibilityStyle]}
        >
          <View style={themedStyles.heroStatsRow}>
            {profileStats.map((balanceStat, index) => {
              const visibleStat = balanceStat;
              const splitStyle =
                index === 0
                  ? leftStatSplitStyle
                  : index === 1
                    ? centerStatSplitStyle
                    : rightStatSplitStyle;

              return (
                <Animated.View
                  key={balanceStat.key}
                  style={[themedStyles.heroStatCard, splitStyle]}
                >
                  <View style={themedStyles.heroStatLabelRow}>
                    <View style={themedStyles.heroStatIconViewport}>
                      <Animated.View
                        style={[themedStyles.heroStatIconLayer, balanceStatsStyle]}
                      >
                        <CurrencyIcon
                          icon={balanceStat.icon}
                          style={themedStyles.heroStatIcon}
                        />
                      </Animated.View>
                      <Animated.View
                        style={[themedStyles.heroStatIconLayer, playerStatsStyle]}
                      >
                        <AppIcon
                          color={designTheme.COLORS.SIGNAL_TEXT}
                          decorative
                          name="playerStats"
                          size={15}
                        />
                      </Animated.View>
                    </View>
                    <TypewriterSwapText
                      adjustsFontSizeToFit
                      animate={!profileModeTransitioning}
                      deletingSpeed={22}
                      initialDelay={60}
                      minimumFontScale={0.78}
                      numberOfLines={1}
                      showCursor={false}
                      style={[
                        themedStyles.heroStatLabel,
                        isPlayerInfoMode && themedStyles.playerStatLabel,
                      ]}
                      text={visibleStat.label}
                      typingSpeed={36}
                    />
                  </View>
                  <Text
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                    numberOfLines={1}
                    style={themedStyles.heroStatValue}
                  >
                    {String(visibleStat.value)}
                  </Text>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>

        <View style={[themedStyles.heroRankRow, { height: statRowHeight }]}>
          <Animated.View style={[themedStyles.heroRankHalf, leftRankSplitStyle]}>
            <RankSplitGroup
              animateText={!profileModeTransitioning}
              contentMode={rankSplitContentMode}
              rankIconCacheId={
                competitiveRank?.currentTier
                  ? `rank:current-v2:${competitiveRank.currentTier}:icon`
                  : undefined
              }
              rankIconUrl={competitiveRank?.currentIcon}
              rankLabel={t("profile_page.current_rank")}
              rankValue={
                competitiveRank?.currentName || t("profile_page.unrated")
              }
              splitProgress={rankSplitProgress}
              stats={actRankSummaryStats.left}
            />
          </Animated.View>
          <Animated.View style={[themedStyles.heroRankHalf, rightRankSplitStyle]}>
            <RankSplitGroup
              animateText={!profileModeTransitioning}
              contentMode={rankSplitContentMode}
              rankIconCacheId={
                competitiveRank?.peakTier
                  ? `rank:current-v2:${competitiveRank.peakTier}:icon`
                  : undefined
              }
              rankIconUrl={competitiveRank?.peakIcon}
              rankLabel={t("profile_page.peak_rank")}
              rankValue={
                competitiveRank?.peakName || t("profile_page.unrated")
              }
              splitProgress={rankSplitProgress}
              stats={actRankSummaryStats.right}
            />
          </Animated.View>
        </View>
      </Animated.View>

      <Animated.View
        accessibilityElementsHidden={!isPlayerInfoMode}
        importantForAccessibility={
          isPlayerInfoMode ? "auto" : "no-hide-descendants"
        }
        pointerEvents={isPlayerInfoMode ? "auto" : "none"}
        style={[themedStyles.heroCompactLayer, compactStyle]}
      >
        <SignalPress
          accessibilityHint={t("profile_page.switch_info_hint")}
          accessibilityLabel={t("profile_page.hero_badge")}
          accessibilityRole="button"
          accessibilityState={{
            selected: isPlayerInfoMode,
            disabled: profileModeTransitioning,
            busy: profileModeTransitioning,
          }}
          disabled={profileModeTransitioning}
          onPress={onToggleMode}
          style={({ pressed }) => [
            themedStyles.heroCompactPressTarget,
            pressed && !profileModeTransitioning && themedStyles.heroModePressed,
          ]}
        >
          <CompactPlayerProfileCard
            avatarCacheId={
              identityDetails?.cardId
                ? `player-card:${identityDetails.cardId}:avatar`
                : undefined
            }
            avatarUrl={identityDetails?.cardArt}
            level={accountLevel}
            name={name}
            regionLabel={regionLabel}
            synced={synced}
            tag={tagLine ? `#${tagLine.replace(/^#/, "")}` : ""}
          />
        </SignalPress>
      </Animated.View>
    </Animated.View>
  );
}
