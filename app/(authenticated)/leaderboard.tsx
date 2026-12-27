import { currentCompetitiveTiers } from "~/utils/competitive-tiers";
import SignalTab from "~/components/ui/SignalTab";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📦 leaderboard.tsx – Màn hình Bảng xếp hạng (Leaderboard) game Valorant
// Hiển thị danh sách người chơi theo thứ hạng cạnh tranh, theo mùa giải

import React from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import TouchableOpacity from "~/components/ui/ContentCardTouchable";
import { ActivityIndicator } from "react-native-paper";
import { CachedImage as Image } from "~/components/CachedImage";
import { useTranslation } from "~/hooks/useAppTranslation";

import AppIcon from "~/components/ui/AppIcon";
import { useUserStore } from "~/hooks/useUserStore";
import { fetchCompetitiveTiers, getAssets } from "~/utils/valorant-assets";
import GlassCard from "~/components/ui/GlassCard";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";
import { RADIUS } from "~/constants/DesignSystem";
import {
  COMPETITIVE_TIER_IDS,
  TIER_COLORS,
} from "~/constants/LeaderboardData";
import { useLeaderboardData } from "~/hooks/useLeaderboardData";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { sanitizeErrorForLog } from "~/utils/log-redaction";

// Kiểu: thông tin một tier cạnh tranh (tên, icon các loại)
type CompetitiveTierInfo = {
  tier: number;
  tierName?: string;
  smallIcon?: string | null;
  largeIcon?: string | null;
  rankTriangleDownIcon?: string | null;
};

// Kiểu: một tập hợp các tier
type CompetitiveTierSet = {
  tiers?: CompetitiveTierInfo[];
};

/**
 * buildTierLookup – Xây dựng Map<number, CompetitiveTierInfo> để tra cứu nhanh
 * @param tierSets – Mảng các CompetitiveTierSet từ API
 * @returns Map ánh xạ số tier → thông tin chi tiết
 */
function buildTierLookup(tierSets: CompetitiveTierSet[] = []) {
  const lookup = new Map<number, CompetitiveTierInfo>();

  for (const tier of currentCompetitiveTiers(tierSets)) {
    if (typeof tier?.tier === "number") lookup.set(tier.tier, tier);
  }

  return lookup;
}

/**
 * getTierIcon – Lấy URL icon đầu tiên khả dụng cho một tier
 * @param tier – Đối tượng CompetitiveTierInfo (hoặc undefined)
 * @returns URL icon hoặc null
 */
function getTierIcon(tier?: CompetitiveTierInfo) {
  return tier?.smallIcon || tier?.largeIcon || tier?.rankTriangleDownIcon || null;
}

/**
 * LeaderboardScreen – Component hiển thị bảng xếp hạng người chơi theo mùa giải
 * Cho phép chọn mùa, tìm kiếm người chơi, xem thứ hạng và rank
 */
export default function LeaderboardScreen() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedFLAT_CARD_STYLE = useThemeValue(FLAT_CARD_STYLE);
  const { t } = useTranslation();
  // Thông tin user từ store
  const user = useUserStore((state) => state.user);

  const { players, loading, refreshing, totalPlayers, seasons, selectedSeason, selectSeason, onRefresh: handleRefresh } = useLeaderboardData(user);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [tierLookup, setTierLookup] = React.useState(() =>
    buildTierLookup(getAssets().competitiveTiers as CompetitiveTierSet[])
  );
  React.useEffect(() => { setSearchQuery(""); }, [user.id, user.region]);

  // Effect: Nếu chưa có tierLookup, fetch competitive tiers từ API
  React.useEffect(() => {
    if (tierLookup.size > 0) return;

    let mounted = true;

    fetchCompetitiveTiers()
      .then((tiers) => {
        if (mounted) {
          setTierLookup(buildTierLookup(tiers as CompetitiveTierSet[]));
        }
      })
      .catch((err) => {
        if (__DEV__) console.error("Failed to fetch competitive tiers:", sanitizeErrorForLog(err));
      });

    return () => {
      mounted = false;
    };
  }, [tierLookup.size]);

  /**
   * filteredPlayers – Danh sách người chơi đã lọc theo từ khóa tìm kiếm
   * So khớp với gameName hoặc tagLine
   */
  const filteredPlayers = React.useMemo(() => {
    if (!searchQuery.trim()) return players;
    const q = searchQuery.toLowerCase();
    return players.filter(
      (p) =>
        (p.gameName ?? "").toLowerCase().includes(q) ||
        (p.tagLine ?? "").toLowerCase().includes(q)
    );
  }, [players, searchQuery]);

  /**
   * handleSeasonChange – Xử lý khi người dùng chọn mùa giải khác
   * @param seasonId – ID mùa giải mới
   */
  const handleSeasonChange = (seasonId: string) => {
    if (seasonId === selectedSeason) return;
    setSearchQuery("");
    selectSeason(seasonId);
  };

  /**
   * renderPlayerRow – Render một hàng người chơi trong danh sách
   * Hiển thị: số thứ hạng, tên, tag, rank icon, RR, số trận thắng
   */
  const renderPlayerRow = ({
    item,
    index,
  }: {
    item: LeaderboardResponse["Players"][0];
    index: number;
  }) => {
    // Màu sắc và thông tin tier
    const tierColor = TIER_COLORS[item.competitiveTier] || designTheme.COLORS.TEXT_SECONDARY;
    const tierInfo = tierLookup.get(item.competitiveTier);
    const tierIcon = getTierIcon(tierInfo);
    const tierName =
      tierInfo?.tierName ||
      COMPETITIVE_TIER_IDS[item.competitiveTier] ||
      `Tier ${item.competitiveTier}`;
    const playerName = item.gameName || "Secret Agent";
    const playerTag = item.tagLine ? `#${item.tagLine}` : "";

    return (
      <View style={themedStyles.playerRow}>
        {/* Số thứ hạng */}
        <Text style={themedStyles.rankText}>
          #{item.leaderboardRank}
        </Text>
        {/* Thông tin người chơi */}
        <View style={themedStyles.playerInfo}>
          <Text style={themedStyles.playerName} numberOfLines={1}>
            {playerName}{playerTag}
          </Text>
          {/* Hàng hiển thị rank */}
          <View style={themedStyles.tierRow}>
            {tierIcon ? (
              <Image
                cacheId={`rank:current-v2:${item.competitiveTier}:icon`}
                source={{ uri: tierIcon }}
                style={themedStyles.tierIcon}
                contentFit="contain"
                cachePolicy="memory-disk"
                priority="low"
                recyclingKey={tierIcon}
              />
            ) : (
              <View style={[themedStyles.tierDot, { backgroundColor: tierColor }]} />
            )}
            <Text style={[themedStyles.tierText, { color: tierColor }]}>
              {tierName}
            </Text>
          </View>
        </View>
        {/* Thống kê bên phải: RR và số trận thắng */}
        <View style={themedStyles.statsRight}>
          <Text style={themedStyles.rrText}>{item.rankedRating}</Text>
          <Text style={themedStyles.winsText}>
            {item.numberOfWins} {t("leaderboard_page.wins")}
          </Text>
        </View>
      </View>
    );
  };

  // Hiển thị loading khi chưa có dữ liệu
  if (loading && players.length === 0) {
    return (
      <View style={themedStyles.centered}>
        <ActivityIndicator animating color={designTheme.COLORS.ACCENT} size="large" />
        <Text style={themedStyles.loadingText}>{t("leaderboard_page.loading")}</Text>
      </View>
    );
  }

  return (
    <View style={themedStyles.screen}>
      {/* Dải chọn mùa giải (season chips) */}
      {seasons.length > 0 && (
        <View style={themedStyles.seasonRow}>
          <AppIcon name="season" size={16} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
          <ScrollView
            horizontal
            style={themedStyles.seasonScroller}
            contentContainerStyle={themedStyles.seasonScrollerContent}
            showsHorizontalScrollIndicator={false}
          >
            {seasons.map((s) => (
              <SignalTab key={s.id}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedSeason === s.id }}
                  style={[
                    themedStyles.seasonChip,
                    themedFLAT_CARD_STYLE,
                    selectedSeason === s.id && themedStyles.seasonChipActive,
                  ]}
                  onPress={() => handleSeasonChange(s.id)}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      themedStyles.seasonChipText,
                      selectedSeason === s.id && themedStyles.seasonChipTextActive,
                    ]}
                  >
                    {s.name}
                  </Text>
                </TouchableOpacity>
              </SignalTab>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Thanh tìm kiếm người chơi */}
      <View style={themedStyles.searchBar}>
        <AppIcon name="search" size={18} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
        <TextInput
          style={themedStyles.searchInput}
          placeholder={t("leaderboard_page.search_placeholder")}
          placeholderTextColor={designTheme.COLORS.TEXT_SECONDARY}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity
            testID="leaderboard-clear-search"
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            hitSlop={13}
            onPress={() => setSearchQuery("")}
          >
            <AppIcon name="close" size={18} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Tổng số người chơi */}
      {totalPlayers > 0 && (
        <Text style={themedStyles.totalText}>
          {t("leaderboard_page.player_count", { count: totalPlayers })}
        </Text>
      )}

      {/* Luôn giữ FlatList để pull-to-refresh hoạt động cả khi danh sách rỗng. */}
      <FlatList
        data={filteredPlayers}
        keyExtractor={(item, index) => item.puuid || `player-${index}`}
        renderItem={renderPlayerRow}
        style={themedStyles.list}
        contentContainerStyle={[
          themedStyles.listContent,
          filteredPlayers.length === 0 && themedStyles.listContentEmpty,
        ]}
        ListEmptyComponent={
          loading ? null : (
            <GlassCard variant="flat" style={themedStyles.emptyCard}>
              <Text style={themedStyles.emptyTitle}>
                {t("leaderboard_page.no_results")}
              </Text>
            </GlassCard>
          )
        }
        refreshControl={
          <AppRefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
        alwaysBounceVertical
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════
// StyleSheet – Định nghĩa tất cả styles cho màn hình Leaderboard
// ═══════════════════════════════════════════════════════════════════
const styles = createThemeValue((theme) => (StyleSheet.create({
  // screen – Container chính full màn hình
  screen: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  // centered – Trung tâm màn hình khi loading
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  // loadingText – Chữ loading bên dưới spinner
  loadingText: {
    marginTop: 12,
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 14,
  },
  // subtitle – Phụ đề
  subtitle: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 22,
    color: theme.COLORS.TEXT_SECONDARY,
  },
  // seasonRow – Hàng chứa các chip chọn mùa
  seasonRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingBottom: 12,
  },
  seasonScroller: {
    flex: 1,
  },
  seasonScrollerContent: {
    gap: 8,
    paddingLeft: 8,
    paddingRight: 20,
  },
  // seasonChip – Chip chọn mùa (mặc định, glass)
  seasonChip: {
    minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.chip,
  },
  // seasonChipActive – Chip mùa đang được chọn (màu accent)
  seasonChipActive: {
    backgroundColor: theme.COLORS.SELECTED,
    borderColor: theme.COLORS.SIGNAL_TEXT, borderBottomWidth: 3,
  },
  // seasonChipText – Text chip mặc định
  seasonChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.COLORS.TEXT_SECONDARY,
  },
  // seasonChipTextActive – Text chip đang active
  seasonChipTextActive: {
    color: theme.COLORS.ON_SELECTED,
  },
  // searchBar – Thanh tìm kiếm người chơi
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.SURFACE,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
  },
  // searchInput – Input tìm kiếm
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: theme.COLORS.TEXT_PRIMARY,
    padding: 0,
  },
  // totalText – Text tổng số người chơi
  totalText: {
    paddingHorizontal: 20,
    fontSize: 12,
    color: theme.COLORS.TEXT_SECONDARY,
    marginBottom: 8,
  },
  // listContent – Content container cho FlatList
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  // playerRow – Một hàng người chơi
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.COLORS.BORDER,
  },
  // rankText – Số thứ hạng (#1, #2, ...)
  rankText: {
    width: 44,
    fontSize: 14,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  // playerInfo – Vùng thông tin người chơi
  playerInfo: {
    flex: 1,
  },
  // playerName – Tên người chơi
  playerName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  // tierRow – Hàng hiển thị rank (icon + tên tier)
  tierRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  // tierDot – Chấm tròn màu rank (khi không có icon)
  tierDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.sm,
  },
  // tierIcon – Icon rank
  tierIcon: {
    width: 20,
    height: 20,
  },
  // tierText – Tên rank
  tierText: {
    fontSize: 12,
    fontWeight: "600",
  },
  // statsRight – Vùng thống kê bên phải (RR + wins)
  statsRight: {
    alignItems: "flex-end",
  },
  // rrText – Số RR (ranked rating)
  rrText: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  // winsText – Số trận thắng
  winsText: {
    fontSize: 11,
    color: theme.COLORS.TEXT_SECONDARY,
    marginTop: 1,
  },
  // emptyCard – Card empty state
  emptyCard: {
    marginTop: 8,
    padding: 24,
    alignItems: "center",
  },
  // emptyTitle – Tiêu đề empty state
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.COLORS.TEXT_SECONDARY,
  },
})));
