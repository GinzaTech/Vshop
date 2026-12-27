import SignalTab from "~/components/ui/SignalTab";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== Import thư viện =====
import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import TouchableOpacity from "~/components/ui/ContentCardTouchable";
import { Searchbar } from "react-native-paper";
import { useTranslation } from "~/hooks/useAppTranslation";

import GalleryEquip from "~/components/GalleryEquip";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";
import { PaperClearIcon, PaperSearchIcon } from "~/components/ui/PaperIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import { useFeatureStore } from "~/hooks/useFeatureStore";
import { EQUIPMENT_SECTIONS, getCollectionBySection, sortEquipItems, buildEquipDisplayList, sanitizeQuery, type EquipmentSectionKey } from "~/components/popups/equipHelpers";
import { RADIUS } from "~/constants/DesignSystem";
import EmptyStateCard from "~/components/ui/EmptyStateCard";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { getAssets, loadAssets } from "~/utils/valorant-assets";
import { useMetadataRevision } from "~/hooks/useMetadataRevision";

// EquipmentSectionKey: kiểu key cho các section (VD: "melee", "sidearm", ...)
// EquipmentDisplayItem: kiểu item hiển thị trong danh sách
type EquipmentDisplayItem = ReturnType<typeof buildEquipDisplayList>[number];

/**
 * Equip — Component hiển thị danh sách trang bị (vũ khí, thẻ, banner, ...)
 * theo section. Cho phép tìm kiếm và lọc theo tab section.
 *
 * State:
 * - activeSection: section đang chọn trên UI (đổi ngay khi bấm tab).
 * - renderedSection: section thực tế đang render (đổi trễ 1 frame qua
 *   requestAnimationFrame để tránh giật khi chuyển tab).
 * - searchQuery: từ khóa tìm kiếm (lọc theo displayName + subtitle).
 * - sectionData (useMemo): toàn bộ section đã sort + build display list,
 *   dựng lại khi snapshot metadata thay đổi.
 * - data (useMemo): items của renderedSection đã lọc theo searchQuery.
 * - renderEquipItem (useCallback): render một item trong grid.
 *
 * @returns {JSX.Element} Màn hình trang bị dạng grid 2-3 cột.
 */
const Equip = () => {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedFLAT_CARD_STYLE = useThemeValue(FLAT_CARD_STYLE);
  const { t } = useTranslation();
  const { width, fontScale } = useAppWindowDimensions();
  const columnCount = width >= 700 ? 3 : fontScale >= 1.3 ? 1 : 2;
  const screenshotModeEnabled = useFeatureStore((state) => state.screenshotModeEnabled);

  // State quản lý
  const [activeSection, setActiveSection] = React.useState<EquipmentSectionKey>(EQUIPMENT_SECTIONS[0].key); // Section đang active (UI)
  const [renderedSection, setRenderedSection] = React.useState<EquipmentSectionKey>(EQUIPMENT_SECTIONS[0].key); // Section thực tế render (delay)
  const [searchQuery, setSearchQuery] = React.useState("");                                                     // Từ khóa tìm kiếm
  useMetadataRevision();
  const metadata = getAssets();
  const refreshApp = React.useCallback(() => loadAssets(true), []);
  const { refreshing, onRefresh } = useAsyncRefresh(refreshApp);

  // sectionFrameRef: ref cho requestAnimationFrame, dùng để delay render section
  // tránh giật lag khi chuyển tab
  const sectionFrameRef = React.useRef<number | null>(null);

  // sectionData: memo theo snapshot metadata, giữ selection/query khi refresh.
  // Mỗi section: lấy collection từ helper, sort, build display list
  const sectionData = React.useMemo(
    () =>
      EQUIPMENT_SECTIONS.reduce<Record<EquipmentSectionKey, EquipmentDisplayItem[]>>(
        (acc, section) => {
          const collection = getCollectionBySection(section.key, metadata);
          acc[section.key] = buildEquipDisplayList(sortEquipItems(collection), section.key);
          return acc;
        },
        {} as Record<EquipmentSectionKey, EquipmentDisplayItem[]>
      ),
    [metadata]
  );

  // data: items của section đang render, đã lọc theo searchQuery (memoized)
  const data = React.useMemo(() => {
    const items = sectionData[renderedSection] ?? [];
    const normalized = sanitizeQuery(searchQuery);
    if (!normalized) return items;
    return items.filter((item) => {
      const primary = item.displayName ?? "";
      const secondary = item.subtitle ?? "";
      return primary.toLowerCase().includes(normalized) || secondary.toLowerCase().includes(normalized);
    });
  }, [renderedSection, searchQuery, sectionData]);

  // handleSectionPress: chuyển section với delay (requestAnimationFrame)
  // Giúp UI mượt hơn, tránh render ngay lập tức
  const handleSectionPress = React.useCallback(
    (section: EquipmentSectionKey) => {
      if (section === activeSection) return;
      setActiveSection(section);
      if (sectionFrameRef.current !== null) cancelAnimationFrame(sectionFrameRef.current);
      sectionFrameRef.current = requestAnimationFrame(() => {
        sectionFrameRef.current = null;
        setRenderedSection(section);
      });
    },
    [activeSection]
  );

  // Cleanup: hủy animation frame khi component unmount
  React.useEffect(() => () => { if (sectionFrameRef.current !== null) cancelAnimationFrame(sectionFrameRef.current); }, []);

  // renderEquipItem: render một item trang bị (memoized)
  const renderEquipItem = React.useCallback(
    ({ item }: { item: EquipmentDisplayItem }) => <GalleryEquip data={item} screenshotModeEnabled={screenshotModeEnabled} />,
    [screenshotModeEnabled]
  );

  return (
    <View style={themedStyles.container}>
      {/* Searchbar: tìm kiếm trang bị */}
      <Searchbar testID="equipment-search-input" placeholder={t("equipment_page.search_placeholder")} value={searchQuery}
        onChangeText={setSearchQuery} icon={PaperSearchIcon} clearIcon={PaperClearIcon} style={themedStyles.searchBar} inputStyle={themedStyles.searchInput}
        iconColor={designTheme.COLORS.TEXT_SECONDARY} accessibilityLabel={t("equipment_page.search_placeholder")} />

      {/* Tab group: các section (melee, sidearm, smg, ...) */}
      <View style={themedStyles.tabGroup} accessibilityRole="tablist">
        {EQUIPMENT_SECTIONS.map((section) => {
          const isActive = section.key === activeSection;
          return (
            <SignalTab key={section.key}>
              <TouchableOpacity
                testID={`equipment-tab-${section.key}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                style={[themedStyles.tabButton, themedFLAT_CARD_STYLE, isActive && themedStyles.tabButtonActive]}
                onPress={() => handleSectionPress(section.key)} activeOpacity={0.85}>
                <Text
                  numberOfLines={fontScale >= 1.3 ? undefined : 2}
                  style={[
                    themedStyles.tabLabel,
                    section.key === "cards" && themedStyles.tabLabelCompact,
                    isActive && themedStyles.tabLabelActive,
                  ]}
                >
                  {t(section.labelKey)}
                </Text>
              </TouchableOpacity>
            </SignalTab>
          );
        })}
      </View>

      {/* Danh sách trang bị dạng lưới 2 cột, tối ưu render với các props */}
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        key={`grid-${columnCount}`}
        renderItem={renderEquipItem}
        numColumns={columnCount}
        columnWrapperStyle={columnCount === 1 ? undefined : themedStyles.listColumn}
        contentContainerStyle={themedStyles.listContent}
        refreshControl={
          <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        alwaysBounceVertical
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyStateCard variant="flat" title={t("equipment_page.empty_title")} subtitle={t("equipment_page.empty_subtitle")} style={themedStyles.emptyState} />}
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        updateCellsBatchingPeriod={24}
      />
    </View>
  );
};

// ===== StyleSheet =====
const styles = createThemeValue((theme) => (StyleSheet.create({
  // Container: nền tối
  container: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND },
  // Header (không dùng)
  header: { paddingHorizontal: 20, paddingTop: 16 },
  // Searchbar: margin ngang 20, trên 18, bo góc 22, nền SURFACE, viền BORDER
  searchBar: { height: 48, marginHorizontal: 20, marginTop: 16, borderRadius: RADIUS.button, backgroundColor: theme.COLORS.SURFACE, borderWidth: 1, borderColor: theme.COLORS.BORDER, elevation: 0 },
  searchInput: { fontSize: 16, color: theme.COLORS.TEXT_PRIMARY },
  // Hàng tabs section
  tabGroup: { flexWrap: "wrap", minHeight: 60, marginTop: 12, paddingHorizontal: 20, paddingBottom: 8, gap: 8, alignItems: "stretch", flexDirection: "row" },
  // tabButton: glass chip (nền trắng xuyên nhẹ + viền rim), layout giữ nguyên
  tabButton: { flexGrow: 1, flexBasis: 78, minHeight: 44, paddingHorizontal: 6, borderRadius: RADIUS.chip, alignItems: "center", justifyContent: "center" },
  tabButtonActive: { backgroundColor: theme.COLORS.SELECTED, borderColor: theme.COLORS.SIGNAL_TEXT, borderBottomWidth: 3 },
  tabLabel: { fontSize: 13, fontWeight: "600", color: theme.COLORS.TEXT_SECONDARY },
  tabLabelCompact: { fontSize: 11, lineHeight: 14 },
  tabLabelActive: { color: theme.COLORS.ON_SELECTED },
  // Nội dung danh sách
  listContent: { paddingHorizontal: 12, paddingBottom: 32, paddingTop: 8 },
  listColumn: { justifyContent: "space-between" },
  // Empty state
  emptyState: { marginTop: 64, marginHorizontal: 20 },
})));

export default Equip;
