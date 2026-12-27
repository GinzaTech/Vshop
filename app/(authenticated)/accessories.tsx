import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📄 app/(authenticated)/accessories.tsx — Cửa hàng phụ kiện (Accessory Shop)
// Hiển thị danh sách các accessories (phụ kiện) có sẵn trong shop của người dùng,
// kèm thanh tìm kiếm, số dư KC và bộ đếm thời gian còn lại.

import React from "react";
import { getStorefrontDeadline } from "~/utils/storefront-deadlines";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import Countdown from "~/components/Countdown";
import ShopAccessoryItem from "~/components/ShopAccessoryItem";
import CurrencyIcon from "~/components/CurrencyIcon";
import { useUserStore } from "~/hooks/useUserStore";

import EmptyStateCard from "~/components/ui/EmptyStateCard";
import InfoPill from "~/components/ui/InfoPill";
import TwoColumnGrid from "~/components/ui/TwoColumnGrid";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import AppIcon from "~/components/ui/AppIcon";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { refreshShopAndBalances } from "~/utils/app-sync";

/**
 * AccessoryShop — Component hiển thị cửa hàng phụ kiện.
 *
 * State:
 * - user (từ useUserStore): Thông tin user (balances, shops.accessory, shops.remainingSecs).
 * - query (state, string): Từ khóa tìm kiếm.
 * - timestamp (number): Thời điểm hết hạn từ mốc nhận storefront đã lưu.
 * - items (useMemo): Danh sách accessory đã lọc theo query.
 *
 * useMemo items: Lọc user.shops.accessory theo query (so sánh không phân biệt hoa/thường).
 *
 * Layout:
 * - Thanh tìm kiếm (search bar) với icon kính lúp.
 * - Hàng metrics: số dư KC + countdown đến lần refresh tiếp theo.
 * - Danh sách items trong TwoColumnGrid (2 cột) hoặc EmptyStateCard nếu không có.
 *
 * @returns {JSX.Element} Màn hình cửa hàng phụ kiện.
 */
function AccessoryShop() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const user = useUserStore((state) => state.user);
  const [query, setQuery] = React.useState(""); // Input tìm kiếm
  // refreshShop: pull-to-refresh làm mới accessory shop + balances
  const refreshShop = React.useCallback(
    () => refreshShopAndBalances(true),
    []
  );
  const { refreshing, onRefresh } = useAsyncRefresh(refreshShop);

  const timestamp = getStorefrontDeadline(user.shops.fetchedAt, user.shops.remainingSecs.accessory);

  // Lọc accessories theo query
  const items = React.useMemo(() => {
    return user.shops.accessory.filter((item) =>
      item.displayName.toLowerCase().includes(query.trim().toLowerCase())
    );
  }, [query, user.shops.accessory]);

  return (
    <ScrollView
      style={themedStyles.screen}
      contentContainerStyle={themedStyles.content}
      refreshControl={
        <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      alwaysBounceVertical
      showsVerticalScrollIndicator={false}
    >
      {/* ── Thanh tìm kiếm ── */}
      <View style={themedStyles.searchBar}>
        <AppIcon name="search" size={20} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
        <TextInput
          testID="accessories-search-input"
          accessibilityLabel={t("accessories_page.search_placeholder")}
          value={query}
          onChangeText={setQuery}
          placeholder={t("accessories_page.search_placeholder")}
          placeholderTextColor={designTheme.COLORS.TEXT_SECONDARY}
          returnKeyType="search"
          style={themedStyles.searchInput}
        />
      </View>

      {/* ── Metrics: KC + Countdown ── */}
      <View style={themedStyles.metricRow}>
        <InfoPill style={[themedStyles.metricPill, themedStyles.kcMetricPill]}>
          <CurrencyIcon icon="kc" style={themedStyles.metricIcon} />
          <Text style={themedStyles.metricText}>{user.balances.kc}</Text>
        </InfoPill>
        <InfoPill style={themedStyles.metricPill}>
          <AppIcon name="clock" size={16} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
          <Countdown
            timestamp={timestamp}
            showIcon={false}
            textStyle={themedStyles.countdownText}
          />
        </InfoPill>
      </View>

      {/* ── Danh sách items hoặc empty state ── */}
      {items.length === 0 ? (
        <EmptyStateCard variant="flat"
          title={t("accessories_page.empty_title")}
          subtitle={t("accessories_page.empty_subtitle")}
        />
      ) : (
        <TwoColumnGrid
            items={items}
            keyExtractor={(item) => item.uuid}
            renderItem={(item) => <ShopAccessoryItem item={item} />}
          />
      )}
    </ScrollView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = createThemeValue((theme) => (StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 36,
  },
  header: {
    marginBottom: 18,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.COLORS.SURFACE,
    borderRadius: 24,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    minHeight: 56,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: theme.COLORS.TEXT_PRIMARY,
  },
  metricRow: {
    flexDirection: "row",
    gap: 12,            // Khoảng cách giữa 2 pill
    marginBottom: 20,
  },
  metricPill: {
    flex: 1,            // Mỗi pill chiếm 1/2 chiều rộng
  },
  kcMetricPill: {
    backgroundColor: theme.COLORS.VALORANT_DARK_BLUE,
    borderColor: "rgba(255,255,255,0.08)",
  },
  metricIcon: {
    width: 14,
    height: 14,
    tintColor: theme.COLORS.PURE_WHITE,
  },
  metricText: {
    color: theme.COLORS.PURE_WHITE,
    fontWeight: "700",
  },
  countdownText: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontWeight: "700",
  },
})));

export default AccessoryShop;
