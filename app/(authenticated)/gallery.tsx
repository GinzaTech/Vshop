import SignalTab from "~/components/ui/SignalTab";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== Import thư viện =====
import React from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import TouchableOpacity from "~/components/ui/ContentCardTouchable";
import { useTranslation } from "~/hooks/useAppTranslation";

import AppIcon from "~/components/ui/AppIcon";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import { useWishlistStore } from "~/hooks/useWishlistStore";
import GalleryWeapon from "~/components/GalleryWeapon";
import { getAssets, loadAssets } from "~/utils/valorant-assets";
import { RADIUS } from "~/constants/DesignSystem";
import EmptyStateCard from "~/components/ui/EmptyStateCard";
import PageIntro from "~/components/ui/PageIntro";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { useMetadataRevision } from "~/hooks/useMetadataRevision";
import { SecondaryBackButton } from "~/features/navigation/SecondaryBackButton";
import {
  getGalleryWishlistId,
  matchesGalleryQuery,
  normalizeGalleryQuery,
} from "~/utils/gallery-filter";

/**
 * useDebounceValue — Custom hook debounce giá trị string.
 * @param {string} value – Giá trị đầu vào thay đổi liên tục (VD: ô tìm kiếm).
 * @param {number} delay – Thời gian trễ (ms) kể từ lần thay đổi cuối.
 * @returns {string} Giá trị đã debounce — chỉ cập nhật sau `delay` ms.
 * Side effect: setTimeout bên trong effect; cleanup clearTimeout khi
 * value/delay đổi hoặc unmount.
 */
function useDebounceValue(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  React.useEffect(() => {
    const handler = setTimeout(() => { setDebouncedValue(value); }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Gallery — Thư viện skin vũ khí với tìm kiếm (debounce) và lọc wishlist.
 *
 * State:
 * - searchQuery: từ khóa thô; debouncedQuery: bản debounce 100ms.
 * - filter: "all" | "wishlist" (chip chọn kiểu hiển thị).
 * - columnCount: số cột grid — 3 nếu width >= 700, ngược lại 2.
 * - gallerySkins (useMemo): skin đã lọc theo query/tier/wishlist, gắn cờ
 *   onWishlist và sort item wishlist lên đầu danh sách.
 * - renderItem (useCallback): render một ô skin trong FlatList.
 *
 * @returns {JSX.Element} Màn hình thư viện skin.
 */
function Gallery() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedFLAT_CARD_STYLE = useThemeValue(FLAT_CARD_STYLE);
  const { t } = useTranslation();
  const { width, fontScale } = useAppWindowDimensions();
  const columnCount = width >= 700 ? 5 : width >= 360 && fontScale < 1.3 ? 3 : 2;
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "wishlist">("all");
  const debouncedQuery = useDebounceValue(searchQuery, 100);

  const skinIds = useWishlistStore((state) => state.skinIds);
  useMetadataRevision();
  const assets = getAssets();
  const refreshApp = React.useCallback(() => loadAssets(true), []);
  const { refreshing, onRefresh } = useAsyncRefresh(refreshApp);

  // gallerySkins: danh sách skin đã lọc + sort (memoized)
  // Lọc theo: query (tên skin), có contentTier, wishlist (nếu filter = "wishlist")
  // Map thêm field onWishlist, sort wishlist items lên đầu
  const gallerySkins = React.useMemo(() => {
    const normalizedQuery = normalizeGalleryQuery(debouncedQuery);

    return assets
      .skins.filter((skin) => {
        const wishlistId = getGalleryWishlistId(skin);
        const matchesQuery = matchesGalleryQuery(skin, normalizedQuery);
        const matchesTier = skin.contentTierUuid;
        const matchesWishlist =
          filter === "all" ||
          (wishlistId !== null && skinIds.includes(wishlistId));
        return Boolean(matchesQuery && matchesTier && matchesWishlist);
      })
      .map((item) => {
        const wishlistId = getGalleryWishlistId(item);
        return {
          ...item,
          onWishlist: wishlistId !== null && skinIds.includes(wishlistId),
        };
      })
      .sort((a, b) => a.onWishlist === b.onWishlist ? 0 : a.onWishlist ? -1 : 1);
  }, [assets, debouncedQuery, filter, skinIds]);

  // renderItem: render một item skin (memoized)
  const renderItem = React.useCallback(
    ({ item }: { item: GalleryItem }) => <GalleryWeapon item={item} />,
    []
  );

  return (
    <View style={themedStyles.screen}>
      {/* Page intro: tiêu đề + phụ đề */}
      <View style={themedStyles.header}>
        <PageIntro title={t("gallery_page.title")} subtitle={t("gallery_page.subtitle")} style={themedStyles.headerIntro} />
        <View style={themedStyles.back}><SecondaryBackButton /></View>
      </View>

      {/* Search bar */}
      <View style={themedStyles.searchBar}>
        <AppIcon name="search" size={20} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
        <TextInput
          testID="gallery-search-input"
          accessibilityLabel={t("gallery_page.search_placeholder")}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t("gallery_page.search_placeholder")}
          placeholderTextColor={designTheme.COLORS.TEXT_SECONDARY}
          style={themedStyles.searchInput}
        />
      </View>

      {/* Chips filter: All / Wishlist */}
      <View style={themedStyles.chips}>
        {[
          { key: "all", label: t("gallery_page.filters.all") },
          { key: "wishlist", label: t("gallery_page.filters.wishlist") },
        ].map((item) => {
          const active = item.key === filter;
          return (
            <SignalTab key={item.key}>
              <TouchableOpacity
                testID={`gallery-filter-${item.key}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(item.key as "all" | "wishlist")}
                activeOpacity={0.85} style={[themedStyles.chip, themedFLAT_CARD_STYLE, active && themedStyles.chipActive]}>
                <Text style={[themedStyles.chipLabel, active && themedStyles.chipLabelActive]}>{item.label}</Text>
              </TouchableOpacity>
            </SignalTab>
          );
        })}
      </View>

      {/* Danh sách skin */}
      <FlatList
        data={gallerySkins}
        keyExtractor={(item) => item.uuid}
        renderItem={renderItem}
        key={`grid-${columnCount}`}
        numColumns={columnCount}
        columnWrapperStyle={gallerySkins.length > 0 ? themedStyles.gridRow : undefined}
        contentContainerStyle={[
          themedStyles.gridContent,
          gallerySkins.length === 0 && themedStyles.gridContentEmpty,
        ]}
        ListEmptyComponent={
          <EmptyStateCard variant="flat"
            title={t("gallery_page.empty_title")}
            subtitle={t("gallery_page.empty_subtitle")}
            style={themedStyles.emptyState}
          />
        }
        refreshControl={
          <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        alwaysBounceVertical
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
      />
    </View>
  );
}

// ===== StyleSheet =====
const styles = createThemeValue((theme) => (StyleSheet.create({
  // Màn hình: nền tối, paddingTop 8
  screen: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND, paddingTop: 8 },
  // Header: marginTop 6, padding ngang 20, marginBottom 18
  header: { marginTop: 6, paddingHorizontal: 20, marginBottom: 18 },
  headerIntro: { paddingRight: 48 },
  back: { position: "absolute", right: 12, top: 0 },
  // Search bar: margin ngang 20, hàng ngang, bo góc 22, nền SURFACE, viền BORDER
  searchBar: { marginHorizontal: 20, flexDirection: "row", alignItems: "center", backgroundColor: theme.COLORS.SURFACE, borderRadius: 22, paddingHorizontal: 16, minHeight: 56, borderWidth: 1, borderColor: theme.COLORS.BORDER },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16, color: theme.COLORS.TEXT_PRIMARY },
  // Hàng chips filter
  chips: { flexWrap: "wrap", flexDirection: "row", gap: 10, paddingHorizontal: 20, marginTop: 14, marginBottom: 10 },
  chip: { minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.chip },
  chipActive: { backgroundColor: theme.COLORS.SELECTED, borderColor: theme.COLORS.SIGNAL_TEXT, borderBottomWidth: 3 },
  chipLabel: { color: theme.COLORS.TEXT_SECONDARY, fontWeight: "600" },
  chipLabelActive: { color: theme.COLORS.ON_SELECTED },
  // Empty state
  emptyState: { margin: 20 },
  // Lưới skin
  gridContent: { paddingHorizontal: 14, paddingBottom: 32, paddingTop: 4 },
  gridContentEmpty: { flexGrow: 1 },
  gridRow: { gap: 12, marginBottom: 12 },
})));

export default Gallery;
