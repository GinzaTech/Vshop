import SignalTab from "~/components/ui/SignalTab";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== Import thư viện =====
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import TouchableOpacity from "~/components/ui/ContentCardTouchable";
import * as Clipboard from "expo-clipboard";
import { useTranslation } from "~/hooks/useAppTranslation";

import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import AppIcon from "~/components/ui/AppIcon";
import GlassCard from "~/components/ui/GlassCard";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";
import { RADIUS } from "~/constants/DesignSystem";
import { CROSSHAIR_DB, type CrosshairData } from "~/constants/CrosshairData";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { fullBackgroundSync } from "~/utils/app-sync";

/**
 * CrosshairRender – Component vẽ preview crosshair dựa trên style
 * (type, color, thickness, gap). Hỗ trợ 4 kiểu: cross, dot, box, circle.
 *
 * @param {Object} props - Props của component.
 * @param {CrosshairData["style"]} props.style - Thông số crosshair cần vẽ.
 * @returns {JSX.Element} View 40x40 chứa hình crosshair tương ứng.
 */
const CrosshairRender = ({ style }: { style: CrosshairData["style"] }) => {
  const { type, color, thickness = 2, gap = 2 } = style;
  const tickStyle = { backgroundColor: color, position: "absolute" as const };
  // center: style căn giữa cho container 40x40
  const center = { justifyContent: "center" as const, alignItems: "center" as const, width: 40, height: 40 };

  // Kiểu dot: hình tròn đặc với đường kính = thickness * 2
  if (type === "dot") {
    return (<View style={center}><View style={{ width: thickness * 2, height: thickness * 2, borderRadius: thickness, backgroundColor: color }} /></View>);
  }

  // Kiểu box: hình vuông rỗng (viền)
  if (type === "box") {
    return (<View style={center}><View style={{ width: 10, height: 10, borderWidth: thickness, borderColor: color, backgroundColor: "transparent" }} /></View>);
  }

  // Kiểu circle: hình tròn rỗng + chấm trung tâm
  if (type === "circle") {
    return (
      <View style={center}>
        <View style={{ width: 20, height: 20, borderWidth: 2, borderColor: color, borderRadius: 10 }} />
        <View style={{ width: 4, height: 4, backgroundColor: color, borderRadius: 2, position: "absolute" }} />
      </View>
    );
  }

  // Kiểu cross (mặc định): 4 thanh (trên, dưới, trái, phải) với gap ở giữa
  const length = 10;
  const offset = gap + length / 2;
  return (
    <View style={center}>
      <View style={[tickStyle, { width: thickness, height: length, top: 20 - offset - length / 2 }]} />
      <View style={[tickStyle, { width: thickness, height: length, bottom: 20 - offset - length / 2 }]} />
      <View style={[tickStyle, { height: thickness, width: length, left: 20 - offset - length / 2 }]} />
      <View style={[tickStyle, { height: thickness, width: length, right: 20 - offset - length / 2 }]} />
    </View>
  );
};

/**
 * CrosshairDatabase – Database crosshair với preview lớn, tìm kiếm và
 * lọc theo category (All / Pro / Content / Fun).
 *
 * State:
 * - selected: crosshair đang preview; nhấn vào item đã chọn lần nữa sẽ
 *   copy code vào clipboard (badge "Copied" 2 giây).
 * - search: từ khóa tìm kiếm (so khớp tên + team).
 * - activeCategory: category đang lọc danh sách.
 * - copiedName: tên crosshair vừa copy (để hiển thị badge).
 * - filteredData (useMemo): danh sách đã lọc theo search + category.
 *
 * @returns {JSX.Element} Màn hình crosshair database.
 */
export default function CrosshairDatabase() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedFLAT_CARD_STYLE = useThemeValue(FLAT_CARD_STYLE);
  const { t } = useTranslation();
  // State quản lý
  const [selected, setSelected] = useState<CrosshairData>(CROSSHAIR_DB[0]); // Crosshair đang được chọn (preview)
  const { fontScale, width } = useAppWindowDimensions();
  const single = fontScale >= 1.3 || width < 350;
  const [editing, setEditing] = useState(false);
  const strip = useRef<ScrollView>(null);
  const positions = useRef<Record<string, number>>({});
  const [search, setSearch] = useState("");                                  // Từ khóa tìm kiếm
  const [activeCategory, setActiveCategory] = useState<string>("All");       // Category đang lọc
  const [copiedName, setCopiedName] = useState<string | null>(null);         // Tên crosshair vừa copy (hiển thị badge)
  // Ref giữ timer ẩn badge "Copied" — phải clear khi unmount tránh leak
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // refreshApp: pull-to-refresh chạy full sync nền (force = true)
  const refreshApp = React.useCallback(() => fullBackgroundSync(true), []);
  const { refreshing, onRefresh } = useAsyncRefresh(refreshApp);

  // Cleanup: hủy timer badge "Copied" khi unmount
  useEffect(
    () => () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  // categories: danh sách category để lọc
  const categories: { value: string; label: string }[] = [
    { value: "All", label: t("crosshair_page.categories.all") },
    { value: "Pro", label: t("crosshair_page.categories.pro") },
    { value: "Content", label: t("crosshair_page.categories.content") },
    { value: "Fun", label: t("crosshair_page.categories.fun") },
  ];

  // filteredData: danh sách crosshair đã lọc theo search + category (memoized)
  const filteredData = useMemo(() => {
    return CROSSHAIR_DB.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.team.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = activeCategory === "All" || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [activeCategory, search]);

  // handlePress: khi nhấn vào crosshair → chọn để preview, nếu đã chọn rồi thì copy code
  const handlePress = async (item: CrosshairData) => {
    if (selected.name === item.name) {
      await Clipboard.setStringAsync(item.code);
      setCopiedName(item.name);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedName(null);
      }, 2000);
      return;
    }
    setSelected(item);
  };

  return (
    <View style={themedStyles.container}>
      {/* Preview header: hiển thị crosshair đang chọn lớn + tên/team */}
      {!editing && <View style={themedStyles.previewHeader}>
        <View style={themedStyles.previewContent}>
          <View style={themedStyles.crosshairTarget}><CrosshairRender style={selected.style} /></View>
          <View style={themedStyles.previewInfo}>
            <Text style={themedStyles.previewName}>{selected.name}</Text>
            <Text style={themedStyles.previewTeam}>{selected.team} - {selected.category}</Text>
          </View>
        </View>
      </View>}

      {/* Body: search bar + tabs + danh sách crosshair */}
      <View style={themedStyles.bodyContent}>
        {/* Toolbar: search + tabs */}
        <View style={themedStyles.toolbar}>
          <View style={themedStyles.searchBar}>
            <AppIcon name="search" size={20} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
            <TextInput onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} style={themedStyles.input} placeholder={t("crosshair_page.search_placeholder")}
              accessibilityLabel={t("crosshair_page.search_placeholder")}
              placeholderTextColor={designTheme.COLORS.TEXT_SECONDARY} value={search} onChangeText={setSearch} />
          </View>
          <ScrollView ref={strip} horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={themedStyles.tabs}>
            {categories.map((category) => (
              <SignalTab key={category.value}>
                <TouchableOpacity
                  onLayout={({ nativeEvent }) => { positions.current[category.value] = nativeEvent.layout.x; }}
                  onPress={() => {
                    setActiveCategory(category.value);
                    strip.current?.scrollTo({ x: Math.max(0, (positions.current[category.value] ?? 0) - 12), animated: false });
                  }}
                  accessibilityRole="tab"
                  accessibilityLabel={category.label}
                  accessibilityState={{ selected: activeCategory === category.value }}
                  style={[themedStyles.tab, themedFLAT_CARD_STYLE, activeCategory === category.value && themedStyles.tabActive]}>
                  <Text style={[themedStyles.tabText, activeCategory === category.value && themedStyles.tabTextActive]}>{category.label}</Text>
                </TouchableOpacity>
              </SignalTab>
            ))}
          </ScrollView>
        </View>

        {/* Danh sách crosshair dạng lưới 2 cột */}
        <FlatList
          data={filteredData}
          keyExtractor={(item) => item.name}
          renderItem={({ item }) => {
            const isSelected = selected.name === item.name;
            const isCopied = copiedName === item.name;
            return (
              <TouchableOpacity
                style={[themedStyles.cardContainer, single && { width: "100%" }]}
                activeOpacity={0.85}
                onPress={() => handlePress(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${item.team}`}
                accessibilityState={{ selected: isSelected }}
              >
                <GlassCard variant="flat" style={[themedStyles.card, isSelected && themedStyles.cardSelected]}>
                  <View style={themedStyles.cardTop}>
                    {isSelected && <AppIcon name="check" size={16} color={designTheme.COLORS.ON_SELECTED} decorative />}
                    <Text style={themedStyles.cardName}>{item.name}</Text>
                    <Text style={[themedStyles.cardTeam, { color: isSelected ? designTheme.COLORS.ON_SELECTED : designTheme.COLORS.TEXT_SECONDARY }]}>{item.team}</Text>
                  </View>
                  <View style={themedStyles.miniPreview}>
                    <CrosshairRender style={{ ...item.style, color: isSelected ? item.style.color : designTheme.COLORS.TEXT_SECONDARY }} />
                  </View>
                  {isCopied ? (
                    <View style={themedStyles.copiedBadge}><Text style={themedStyles.copiedText}>{t("crosshair_page.copied")}</Text></View>
                  ) : (
                    <View style={themedStyles.cardFooter}><AppIcon name="crosshair" size={14} color={designTheme.COLORS.TEXT_SECONDARY} decorative /></View>
                  )}
                </GlassCard>
              </TouchableOpacity>
            );
          }}
          key={single ? "one" : "two"} keyboardShouldPersistTaps="handled" numColumns={single ? 1 : 2}
          columnWrapperStyle={single ? undefined : themedStyles.columnWrapper}
          contentContainerStyle={themedStyles.listContainer}
          refreshControl={
            <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          alwaysBounceVertical
          showsVerticalScrollIndicator={false}
        />
      </View>
    </View>
  );
}

// ===== StyleSheet =====
const styles = createThemeValue((theme) => (StyleSheet.create({
  // Container chính: nền tối
  container: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND },
  // Preview header: hiển thị crosshair lớn + thông tin
  previewHeader: { marginHorizontal: 16, marginTop: 16, marginBottom: 8, borderRadius: RADIUS.card, backgroundColor: theme.COLORS.SURFACE, borderWidth: 1, borderColor: theme.COLORS.BORDER, minHeight: 200, justifyContent: "center", alignItems: "center" },
  previewContent: { alignItems: "center", gap: 12 },
  // Vòng tròn nền cho preview crosshair
  crosshairTarget: { width: 84, height: 84, borderRadius: 42, backgroundColor: theme.COLORS.SURFACE_MUTED, borderWidth: 1, borderColor: theme.COLORS.BORDER, justifyContent: "center", alignItems: "center" },
  previewInfo: { alignItems: "center" },
  previewName: { fontSize: 24, fontWeight: "700", color: theme.COLORS.TEXT_PRIMARY },
  previewTeam: { color: theme.COLORS.TEXT_SECONDARY, fontWeight: "600", fontSize: 14, marginTop: 2 },
  // Body: phần còn lại của màn hình
  bodyContent: { flex: 1 },
  // Toolbar: search + tabs
  toolbar: { padding: 16, paddingBottom: 8 },
  // Search bar
  searchBar: { flexDirection: "row", backgroundColor: theme.COLORS.SURFACE, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, alignItems: "center", marginBottom: 12, borderWidth: 1, borderColor: theme.COLORS.BORDER },
  input: { marginLeft: 10, color: theme.COLORS.TEXT_PRIMARY, flex: 1, fontSize: 14 },
  // Hàng tabs category
  tabs: { flexDirection: "row", gap: 10 },
  tab: { minHeight: 44, minWidth: 44, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 14, borderRadius: RADIUS.chip },
  tabActive: { backgroundColor: theme.COLORS.SELECTED, borderColor: theme.COLORS.SIGNAL_TEXT, borderBottomWidth: 3 },
  tabText: { color: theme.COLORS.TEXT_SECONDARY, fontSize: 12, fontWeight: "600" },
  tabTextActive: { color: theme.COLORS.ON_SELECTED },
  // Danh sách lưới
  listContainer: { padding: 16, paddingTop: 8, paddingBottom: 36 },
  columnWrapper: { justifyContent: "space-between" },
  // Card crosshair
  cardContainer: { width: "48%", marginBottom: 12 },
  card: { minHeight: 110, justifyContent: "space-between" },
  cardSelected: { backgroundColor: theme.COLORS.SELECTED, borderColor: theme.COLORS.SIGNAL_TEXT },
  // Header card: tên + team
  cardTop: { flexWrap: "wrap", gap: 4, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardName: { color: theme.COLORS.TEXT_PRIMARY, fontWeight: "700", fontSize: 15 },
  cardTeam: { fontSize: 12, fontWeight: "700" },
  // Mini preview trong card
  miniPreview: { alignItems: "center", justifyContent: "center", flex: 1, marginVertical: 4 },
  cardFooter: { alignItems: "flex-end" },
  // Badge "Copied!" khi copy thành công
  copiedBadge: { position: "absolute", bottom: 10, right: 10, backgroundColor: theme.COLORS.PURE_BLACK, paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.sm },
  copiedText: { color: theme.COLORS.PURE_WHITE, fontSize: 10, fontWeight: "700" },
})));
