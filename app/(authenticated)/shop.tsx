import SignalTab from "~/components/ui/SignalTab";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📦 shop.tsx – Màn hình Cửa hàng chính (Daily Shop) Valorant
// Hiển thị các skin có sẵn trong cửa hàng hàng ngày, có bộ lọc "Tất cả" / "Yêu thích",
// kèm đếm ngược thời gian làm mới và số dư VP

import React from "react";
import { getStorefrontDeadline } from "~/utils/storefront-deadlines";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Countdown from "~/components/Countdown";
import ShopItem from "~/components/ShopItem";
import { useUserStore } from "~/hooks/useUserStore";
import { useBundleOwnership } from "~/hooks/useBundleOwnership";
import { useWishlistStore } from "~/hooks/useWishlistStore";

import EmptyStateCard from "~/components/ui/EmptyStateCard";
import InfoPill from "~/components/ui/InfoPill";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import AppIcon from "~/components/ui/AppIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { refreshShopAndBalances } from "~/utils/app-sync";
import { getPrimaryTabContentBottomPadding } from "~/constants/Layout";

const CONTENT_PADDING = 20;
const GRID_GAP = 12;
const TABLET_MIN_CARD_WIDTH = 180;

/**
 * Shop – Component chính hiển thị cửa hàng hàng ngày
 * Gồm header (avatar, balance, chào), bộ lọc (all/wishlist),
 * metric row (VP balance + countdown), và danh sách item dạng grid 2 cột
 */
function Shop() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const { width, fontScale } = useAppWindowDimensions();
  const insets = useSafeAreaInsets();
  const user = useUserStore((state) => state.user);
  const { isOwned, reload: reloadOwnership } = useBundleOwnership("skins");
  const [mode, setMode] = React.useState<"all" | "wishlist">("all");
  const skinIds = useWishlistStore((state) => state.skinIds);
  // refreshShop: pull-to-refresh làm mới daily shop + balances (force = true)
  const refreshShop = React.useCallback(
    async () => { await Promise.all([refreshShopAndBalances(true), reloadOwnership()]); },
    [reloadOwnership]
  );
  const { refreshing, onRefresh } = useAsyncRefresh(refreshShop);

  // The receipt-based deadline stays fixed across renders and cache restoration.
  const timestamp = getStorefrontDeadline(user.shops.fetchedAt, user.shops.remainingSecs.main);

  // filteredItems: item shop theo bộ lọc (memoized) — "all" trả nguyên
  // danh sách, "wishlist" chỉ giữ item có level đầu tiên nằm trong wishlist.
  const filteredItems = React.useMemo(() => {
    if (mode === "all") return user.shops.main;
    return user.shops.main.filter((item) =>
      skinIds.includes(item.levels[0]?.uuid),
    );
  }, [mode, skinIds, user.shops.main]);

  // Bốn offer hằng ngày thành 2x2 trên phone; tablet tối đa bốn cột.
  const columnCount = width >= 700 && fontScale < 1.3
    ? Math.min(4, Math.max(2, Math.floor(
        (width - CONTENT_PADDING * 2 + GRID_GAP) / (TABLET_MIN_CARD_WIDTH + GRID_GAP)
      )))
    : width < 700 && fontScale >= 1.3 ? 1 : 2;
  // Chiều rộng mỗi card = (width - padding - gap*(n-1)) / n (làm tròn xuống)
  const cardWidth = Math.floor(
    (width - CONTENT_PADDING * 2 - GRID_GAP * (columnCount - 1)) / columnCount
  );

  // Chữ cái đầu tên user dùng làm avatar
  const initials = (user.name || "V").slice(0, 1).toUpperCase();

  return (
    <ScrollView
      removeClippedSubviews={Platform.OS === "android"}
      style={themedStyles.screen}
      contentContainerStyle={[
        themedStyles.content,
        { paddingBottom: getPrimaryTabContentBottomPadding(insets.bottom) },
      ]}
      refreshControl={
        <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      alwaysBounceVertical
      showsVerticalScrollIndicator={false}
    >
      {/* Premium Custom Header Row: avatar, tên, chào, balance VP */}
      <View style={[themedStyles.headerRow, fontScale >= 1.3 && themedStyles.stackedHeader]}>
        <View style={[themedStyles.headerLeft, fontScale >= 1.3 && { flex: 0, width: "100%" }]}>
          <View style={themedStyles.avatar}>
            <Text style={themedStyles.avatarText}>{initials}</Text>
          </View>
          <View style={themedStyles.headerTextContainer}>
            <Text style={themedStyles.headerTitle}>Vshop</Text>
            <Text numberOfLines={2} style={themedStyles.headerSubtitle}>
              {t("shop_page.greeting", { name: user.name || t("shop_page.agent_fallback") })}
            </Text>
          </View>
        </View>
        <View style={themedStyles.headerBalancePill}>
          <Text style={themedStyles.headerBalanceText}>{user.balances.vp} {t("vp")}</Text>
          <View style={themedStyles.headerBalanceIconWrapper}>
            <Text style={themedStyles.headerBalanceIconText}>Ⓢ</Text>
          </View>
        </View>
      </View>

      {/* Bộ lọc và countdown dùng chung baseline để không bị lệch hàng. */}
      <View style={themedStyles.filterBar}>
        <View style={themedStyles.filterOptions}>
          <SignalTab>
            <TouchableOpacity
              testID="shop-filter-all"
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === "all" }}
              activeOpacity={0.85}
              style={[themedStyles.chip, mode === "all" && themedStyles.chipActive]}
              onPress={() => setMode("all")}
            >
              <Text style={[themedStyles.chipLabel, mode === "all" && themedStyles.chipLabelActive]}>
                {t("shop_page.filters.all")}
              </Text>
            </TouchableOpacity>
          </SignalTab>

          <SignalTab>
            <TouchableOpacity
              testID="shop-filter-wishlist"
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === "wishlist" }}
              activeOpacity={0.85}
              style={[themedStyles.chip, mode === "wishlist" && themedStyles.chipActive]}
              onPress={() => setMode("wishlist")}
            >
              <View style={themedStyles.chipWishlistContent}>
                <View style={themedStyles.wishlistIcon}>
                  <AppIcon
                    name={mode === "wishlist" ? "wishlistFilled" : "wishlist"}
                    size={15}
                    color={mode === "wishlist" ? designTheme.COLORS.ON_SELECTED : designTheme.COLORS.TEXT_PRIMARY}
                    decorative
                  />
                </View>
                <Text style={[themedStyles.chipLabel, mode === "wishlist" && themedStyles.chipLabelActive]}>
                  {t("shop_page.filters.wishlist")}
                </Text>
              </View>
            </TouchableOpacity>
          </SignalTab>
        </View>

        <InfoPill testID="shop-refresh-countdown" style={themedStyles.metricPill}>
          <AppIcon name="clock" size={15} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
          <Countdown
            timestamp={timestamp}
            compact
            showIcon={false}
            textStyle={themedStyles.countdownText}
          />
        </InfoPill>
      </View>

      {/* Empty state khi không có item */}
      {filteredItems.length === 0 ? (
        <EmptyStateCard variant="flat"
          title={t("shop_page.empty_title")}
          subtitle={t("shop_page.empty_subtitle")}
          style={themedStyles.emptyState}
        />
      ) : (
        <>
          <View style={themedStyles.todayShopHeader}>
            <Text style={themedStyles.todayShopMeta}>
              {t("shop_page.items_count", { count: filteredItems.length })}
            </Text>
          </View>
          <View style={themedStyles.list} removeClippedSubviews={Platform.OS === "android"}>
            {filteredItems.map((item) => (
              <View key={item.uuid} style={{ width: cardWidth }}>
                <ShopItem item={item} owned={isOwned(item)} />
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════
// StyleSheet – Định nghĩa styles cho màn hình Shop
// ═══════════════════════════════════════════════════════════════════
const styles = createThemeValue((theme) => (StyleSheet.create({
  // screen – Container chính
  screen: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  // content – Padding ScrollView
  content: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 32,
  },
  // headerRow – Hàng header (avatar + balance)
  stackedHeader: { flexDirection: "column", gap: 10, alignItems: "flex-start" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 24,
  },
  // headerLeft – Bên trái header (avatar + text)
  headerLeft: {
    flex: 1, minWidth: 0, marginRight: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  // headerTextContainer – Vùng text bên cạnh avatar
  headerTextContainer: {
    flex: 1, minWidth: 0,
    marginLeft: 12,
  },
  // headerTitle – Tiêu đề "Vshop"
  headerTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: theme.COLORS.TEXT_PRIMARY,
    letterSpacing: -0.5,
  },
  // headerSubtitle – Câu chào người dùng
  headerSubtitle: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.COLORS.TEXT_SECONDARY,
    marginTop: 2,
  },
  // headerBalancePill – Pill hiển thị số dư VP
  headerBalancePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.COLORS.SURFACE,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
  },
  // headerBalanceText – Số dư VP
  headerBalanceText: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
    marginRight: 6,
  },
  // headerBalanceIconWrapper – Icon Ⓢ trong pill
  headerBalanceIconWrapper: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.COLORS.PURE_BLACK,
    alignItems: "center",
    justifyContent: "center",
  },
  // headerBalanceIconText – Chữ Ⓢ
  headerBalanceIconText: {
    fontSize: 10,
    fontWeight: "900",
    color: theme.COLORS.PURE_WHITE,
  },
  // avatar – Vòng tròn avatar
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.COLORS.SURFACE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
  },
  // avatarText – Chữ cái đầu trong avatar
  avatarText: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  // filterBar – Wrap filters and timer when space is limited.
  filterBar: {
    flexWrap: "wrap",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 24,
  },
  filterOptions: {
    flexWrap: "wrap", maxWidth: "100%",
    flexDirection: "row",
    flexShrink: 1,
    gap: 6,
  },
  // chip – Chip filter mặc định
  chip: {
    maxWidth: "100%",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: theme.COLORS.SURFACE,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
  },
  // chipActive
  chipActive: {
    backgroundColor: theme.COLORS.SELECTED,
    borderColor: theme.COLORS.SIGNAL_TEXT, borderBottomWidth: 3,
  },
  // chipLabel – Text chip mặc định
  chipLabel: {
    flexShrink: 1,
    color: theme.COLORS.TEXT_PRIMARY,
    fontWeight: "700",
    fontSize: 13,
  },
  // chipLabelActive
  chipLabelActive: {
    color: theme.COLORS.ON_SELECTED,
  },
  // chipWishlistContent – Nội dung chip wishlist (icon + text)
  chipWishlistContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  wishlistIcon: {
    marginRight: 5,
  },
  // metricPill – Pill thông số
  metricPill: {
    minHeight: 44,
    paddingVertical: 6,
    marginLeft: "auto",
    paddingHorizontal: 10,
    gap: 4,
    borderRadius: 999,
  },
  countdownText: {
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  // todayShopHeader – Header "Today's shop"
  todayShopHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 16,
  },
  // todayShopMeta – Số lượng item trong shop
  todayShopMeta: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.COLORS.TEXT_SECONDARY,
  },
  // list – Grid flexWrap (giống Night Market)
  list: {
    overflow: "hidden",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
    marginBottom: 24,
  },
  // emptyState – Margin cho empty state card
  emptyState: {
    marginTop: 4,
  },
})));

export default Shop;
