import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== profile-screen.styles.ts – Styles màn Profile (ProfileScreen + picker) =====
// Nhóm theo vùng, tên style bắt đầu bằng prefix mục đích: hero* (hero card),
// picker*/identity*/chroma* (picker modal), segment* (thanh tab), profileSkin*
// (card skin), collection* (tab bộ sưu tập). Xem chú thích chi tiết ở ProfileScreen.
import { StyleSheet } from "react-native";

import { RADIUS, SPACING } from "~/constants/DesignSystem";
import { PROFILE_METRIC_CARD_STYLE } from "~/components/profile/profile-metric.styles";
import { PROFILE_HERO_COMPACT_HEIGHT } from "~/features/profile/profile-transition";

export const styles = createThemeValue((theme) => (StyleSheet.create({
  // ── Khung màn + pager ngang giữa các tab ──
  container: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
    overflow: "hidden",
  },
  profilePager: {
    flex: 1,
  },
  profileBodyStack: {
    flex: 1,
    position: "relative",
  },
  profileBodyStackCollapsible: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
  },
  // Header thu gọn được (chứa top bar + hero + segment)
  profilePageHeader: {
    zIndex: 2,
  },
  profileBodyLayer: {
    ...StyleSheet.absoluteFill,
  },
  profileTabPage: {
    flex: 1,
  },
  profilePageSwipeZone: {
    height: 12,
  },
  // ── Top bar: avatar + tiêu đề + balance pill ──
  topHeaderRow: {
    minHeight: 56,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  topAvatarButton: {
    width: 48,
    height: 48,
    position: "relative",
  },
  topAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  topAvatarImage: {
    width: "100%",
    height: "100%",
    transform: [{ scale: 1.08 }],
  },
  topAvatarEditBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.COLORS.PURE_BLACK,
    borderWidth: 2,
    borderColor: theme.COLORS.SURFACE,
  },
  topAvatarText: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  topHeaderTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
    letterSpacing: -0.5,
  },
  topHeaderSpacer: {
    width: 48,
    height: 48,
  },
  // ── Hero card: tên, subtitle, meta, stats, rank ──
  heroCard: {
    position: "relative",
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: RADIUS.card,
    overflow: "hidden",
  },
  heroSurface: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    borderRadius: RADIUS.card,
    backgroundColor: theme.COLORS.SURFACE,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
  },
  heroExpandedSurface: {
    bottom: 0,
  },
  heroCompactSurface: {
    height: PROFILE_HERO_COMPACT_HEIGHT,
  },
  heroExpandedLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  heroCompactLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    height: PROFILE_HERO_COMPACT_HEIGHT,
  },
  heroCompactPressTarget: {
    flex: 1,
  },
  heroTopRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
    alignItems: "center",
  },
  // Toggle hero/profile info (thumb trượt + nhãn typewriter)
  heroModeToggle: {
    width: 150,
    height: 48,
    flexShrink: 0,
  },
  heroModeSurface: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 36,
    borderRadius: RADIUS.chip,
    overflow: "hidden",
  },
  heroModePressTarget: {
    flex: 1,
    justifyContent: "center",
  },
  heroModePressed: {
    opacity: 0.76,
  },
  heroModeThumb: {
    position: "absolute",
    left: 5,
    top: 12,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: theme.COLORS.SURFACE,
  },
  heroModeLabelViewport: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  // Keep either controller thumb endpoint clear while the expanded layer fades.
  heroModeLabelEquipmentSlot: { paddingLeft: 31, paddingRight: 31 },
  heroModeLabelInfoSlot: { paddingLeft: 31, paddingRight: 31 },
  heroModeLabel: {
    fontSize: 11,
    lineHeight: 14,
    width: "100%",
    fontWeight: "800",
    textAlign: "center",
  },
  // Pill region (double-tap mở/thu hàng stats)
  heroRegionPill: {
    flexShrink: 0,
    minHeight: 48,
    justifyContent: "center",
  },
  heroRegionSurface: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    minHeight: 30,
    borderRadius: 999,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  heroRegionText: {
    fontSize: 11,
    flexShrink: 0,
    paddingEnd: 3,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
    letterSpacing: 0.6,
  },
  // Tên người chơi + tagline
  heroNameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    width: "100%",
    marginTop: 8,
    gap: 8,
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 28,
    paddingRight: 8,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  heroTagPill: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.SELECTED,
  },
  heroTagText: {
    fontSize: 11,
    paddingHorizontal: 2,
    fontWeight: "800",
    color: theme.COLORS.ON_SELECTED,
    letterSpacing: 0.3,
  },
  // Hàng meta pill (cấp tài khoản, trạng thái sync)
  heroMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  heroMetaPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  heroMetaText: {
    marginLeft: 6,
    fontSize: 11,
    fontWeight: "600",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  // Hàng 3 stat card (balances hoặc hiệu suất)
  heroStatsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  heroStatsViewport: {
    position: "relative",
    height: 72,
    marginTop: 8,
  },
  heroStatCard: {
    ...resolveThemeValue(PROFILE_METRIC_CARD_STYLE, theme.mode),
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 18,
  },
  heroStatLabelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroStatIconViewport: {
    position: "relative",
    width: 15,
    height: 15,
  },
  heroStatIconLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  heroStatIcon: {
    tintColor: theme.COLORS.TEXT_PRIMARY,
    width: 14,
    height: 14,
  },
  heroStatLabel: {
    flexShrink: 1,
    minWidth: 0,
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "800",
    color: theme.COLORS.TEXT_SECONDARY,
  },
  playerStatLabel: {
    color: theme.COLORS.TEXT_SECONDARY,
  },
  heroStatValue: {
    width: "100%",
    minWidth: 0,
    flexShrink: 1,
    marginTop: 4,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800",
    color: theme.COLORS.TEXT_PRIMARY,
  },
  // Hàng rank hiện tại + peak (RankSplitGroup)
  heroRankRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 8,
    height: 64,
  },
  heroRankHalf: {
    flex: 1,
    minWidth: 0,
  },
  // ── Nội dung chính từng tab + trạng thái ──
  pageScroll: {
    flex: 1,
  },
  pageScrollContent: {
    paddingBottom: 32,
  },
  pageBody: {
    paddingHorizontal: 16,
  },
  // Khối loading/error/empty giữa màn
  pageStatus: {
    minHeight: 240,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  // ── Picker modal (bottom sheet) ──
  pickerModalContainer: {
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  pickerSheet: {
    maxHeight: "82%",
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
  },
  pickerHandle: {
    alignSelf: "center",
    width: 52,
    height: 5,
    borderRadius: 999,
    backgroundColor: theme.COLORS.BORDER,
    marginBottom: 14,
  },
  // Header sheet: tiêu đề + spinner + nút đóng
  pickerHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  pickerHeaderText: {
    flex: 1,
    paddingRight: 12,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  pickerSubtitle: {
    marginTop: 4,
    fontSize: 13,
  },
  pickerCloseButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerErrorText: {
    marginBottom: 12,
    color: theme.COLORS.WARNING,
    fontSize: 13,
    fontWeight: "600",
  },
  // Ô tìm kiếm cho picker identity
  identityPickerSearch: {
    minHeight: 44,
    marginBottom: 12,
    borderRadius: 8,
    elevation: 0,
    borderWidth: 1,
  },
  // Option player card dạng grid
  identityPlayerCardOption: {
    width: "48%",
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
    marginBottom: 12,
  },
  identityPlayerCardVisual: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 6,
    overflow: "hidden",
    position: "relative",
  },
  identityPlayerCardImage: {
    width: "100%",
    height: "100%",
  },
  identityPickerSelectedBadge: {
    position: "absolute",
    right: 7,
    top: 7,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  identityPlayerCardName: {
    minHeight: 34,
    marginTop: 8,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
  },
  identityTitleListContent: {
    paddingBottom: 8,
  },
  // Option player title dạng list
  identityTitleOption: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  identityTitleOptionText: {
    flex: 1,
    paddingRight: 12,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
  },
  // Tab chọn Graffiti/Flex trong expression picker
  expressionPickerTabs: {
    flexDirection: "row",
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    padding: 4,
    marginBottom: 12,
  },
  expressionPickerTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADIUS.chip,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  expressionPickerTabText: {
    fontSize: 13,
    fontWeight: "700",
  },
  // Danh sách options dùng chung
  pickerList: {
    minHeight: 240,
  },
  pickerListContent: {
    paddingBottom: 8,
  },
  pickerGridRow: {
    justifyContent: "space-between",
  },
  pickerEmptyState: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  pickerEmptyText: {
    fontSize: 13,
    textAlign: "center",
  },
  // Card option skin/spray (2 cột)
  pickerOptionCard: {
    width: "48%",
    borderRadius: 22,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  pickerOptionVisual: {
    height: 104,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    marginBottom: 10,
  },
  pickerOptionImage: {
    width: "100%",
    height: "100%",
  },
  pickerOptionTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  pickerOptionSubtitle: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600",
  },
  // Hàng hint chroma (swatch nhỏ + số dư)
  pickerChipHintRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 2,
  },
  pickerChipHint: {
    width: 16,
    height: 16,
    borderRadius: 8,
    overflow: "hidden",
    marginRight: 4,
    borderWidth: 1,
    borderColor: "rgba(23,26,31,0.08)",
  },
  pickerChipHintImage: {
    width: "100%",
    height: "100%",
  },
  pickerChipHintMore: {
    minWidth: 22,
    height: 16,
    paddingHorizontal: 5,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.72)",
    marginRight: 4,
    borderWidth: 1,
    borderColor: "rgba(23,26,31,0.08)",
  },
  pickerChipHintMoreText: {
    fontSize: 10,
    fontWeight: "700",
  },
  pickerChipHintText: {
    marginLeft: 4,
    fontSize: 10,
    fontWeight: "600",
  },
  // Hàng badge (tier, upgrade level)
  pickerOptionMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },
  pickerOptionBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    marginRight: 6,
    marginBottom: 6,
  },
  pickerOptionDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginRight: 6,
  },
  pickerOptionBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  pickerSelectedText: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: "700",
  },
  // ── Panel chọn chroma (long-press skin) ──
  chromaPanel: {
    marginTop: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    position: "relative",
  },
  chromaPanelClose: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    zIndex: 1,
  },
  chromaPanelTitle: {
    fontSize: 14,
    fontWeight: "700",
    paddingRight: 34,
  },
  chromaPanelSubtitle: {
    marginTop: 2,
    fontSize: 12,
    paddingRight: 34,
  },
  chromaChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },
  chromaChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  chromaChipPreview: {
    width: 18,
    height: 18,
    borderRadius: 9,
    overflow: "hidden",
    marginRight: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  chromaChipPreviewImage: {
    width: "100%",
    height: "100%",
  },
  chromaChipText: {
    fontSize: 11,
    fontWeight: "700",
  },
  // ── Section trang bị (identity, spray) ──
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  // ── Thanh segment (tab chính + tab stats) ──
  segmentContainer: {
    backgroundColor: theme.COLORS.SURFACE,
    position: "relative",
    height: 50,
    borderRadius: 25,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
  },
  segmentLayer: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  segmentIndicator: {
    position: "absolute",
    left: 8,
    top: 6,
    bottom: 6,
    borderRadius: 19,
    backgroundColor: theme.COLORS.SELECTED,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  segmentLabel: {
    width: "100%",
    minWidth: 0,
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  // ── Section identity trên trang loadout ──
  identityContainer: {
    flexDirection: "row",
    borderRadius: RADIUS.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SURFACE,
  },
  identityImageFrame: {
    width: "33.333333%",
    height: 120,
    position: "relative",
  },
  identityImage: {
    width: "100%",
    height: "100%",
  },
  identityLevelBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    minWidth: 48,
    height: 28,
    borderRadius: 999,
    paddingHorizontal: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(26, 29, 36, 0.86)",
  },
  identityLevelText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
    marginLeft: 4,
  },
  identityInfo: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    justifyContent: "space-between",
  },
  identityCardNameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 0,
  },
  identityTitle: {
    flex: 1,
    paddingRight: 8,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
  },
  identityTitleAction: {
    minHeight: 48,
    marginTop: SPACING.xs,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  identityActionText: {
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
  },
  identityActionLabel: {
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 11,
    fontWeight: "700",
  },
  identityActionValue: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
  },
  // ── Danh sách spray/flex đã trang bị ──
  sprayList: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  sprayCard: {
    width: "48%",
    marginBottom: 12,
    borderRadius: RADIUS.card,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    backgroundColor: theme.COLORS.SURFACE,
  },
  sprayImage: {
    width: 77,
    height: 77,
    marginBottom: 10,
  },
  sprayName: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
    textAlign: "center",
  },
  spraySlot: {
    fontSize: 12,
    textAlign: "center",
    opacity: 0.8,
  },
  // ── Nhóm vũ khí theo category (trang trang bị cũ) ──
  categorySection: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
    marginLeft: 4,
  },
  weaponCard: {
    flexDirection: "row",
    marginBottom: 12,
    borderRadius: RADIUS.card,
    padding: 14,
    minHeight: 128,
    borderWidth: 1,
    alignItems: "center",
  },
  syncedWeaponCard: {
    padding: 12,
    minHeight: 112,
    borderRadius: 22,
  },
  weaponDetails: {
    flex: 1,
    marginRight: 12,
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
  },
  weaponTags: {
    flexDirection: "row",
    marginTop: 4,
    flexWrap: "wrap",
  },
  weaponTag: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    marginRight: 6,
    marginBottom: 4,
    borderWidth: 1,
  },
  weaponTagText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  weaponImageWrapper: {
    width: 116,
    height: 96,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    overflow: "hidden",
  },
  syncedWeaponImageWrapper: {
    width: 104,
    height: 88,
    borderRadius: 20,
    padding: 8,
  },
  weaponImage: {
    width: "100%",
    height: "100%",
  },
  // ── Hàng skin theo category (tab skins) ──
  profileSkinCategoryRow: {
    paddingHorizontal: 16,
  },
  profileSkinCategoryTitleSwipeSurface: {
    alignSelf: "stretch",
    marginBottom: 8,
  },
  profileSkinCardLane: {
    flexDirection: "row",
  },
  profileSkinRowWhitespace: {
    flex: 1,
  },
  profileSkinCategorySpacer: {
    height: 16,
  },
  profileSkinCategoryTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  profileSkinRow: {
    gap: 8,
    paddingRight: 8,
  },
  // Card skin nhỏ gọn (CompactProfileSkinCard)
  profileSkinCard: {
    backgroundColor: theme.COLORS.SURFACE,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    marginBottom: 8,
    overflow: "hidden",
  },
  profileSkinVisual: {
    aspectRatio: 2.25,
    minHeight: 96,
    backgroundColor: "transparent",
    borderBottomWidth: 1,
    padding: 6,
    gap: 4,
  },
  profileSkinBadgeRow: {
    minHeight: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  profileSkinImageStage: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  profileSkinImage: {
    width: "100%",
    height: "100%",
  },
  profileSkinTierBadge: {
    flexShrink: 1,
    minWidth: 0,
    borderRadius: RADIUS.sm,
    maxWidth: "78%",
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  profileSkinTierText: {
    fontSize: 11,
    fontWeight: "800",
  },
  profileSkinLevelBadge: {
    backgroundColor: theme.COLORS.PURE_BLACK,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  profileSkinLevelText: {
    color: theme.COLORS.PURE_WHITE,
    fontSize: 11,
    fontWeight: "800",
  },
  profileSkinContent: {
    paddingHorizontal: 6,
    paddingTop: 4,
    paddingBottom: 5,
  },
  profileSkinWeaponName: {
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 11,
    fontWeight: "500",
    marginBottom: 2,
  },
  profileSkinName: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 16,
    minHeight: 32,
  },
  // ── Tab collection: tìm kiếm + lọc vũ khí ──
  searchBar: {
    flex: 1,
    borderRadius: 20,
    elevation: 0,
    borderWidth: 1,
  },
  collectionSearchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  collectionFilterRow: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    paddingTop: 2,
  },
  // Chip lọc theo vũ khí
  collectionFilterChip: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.SURFACE,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    marginRight: 8,
  },
  collectionFilterChipActive: {
    backgroundColor: theme.COLORS.PURE_BLACK,
    borderColor: theme.COLORS.PURE_BLACK,
  },
  collectionFilterChipText: {
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 12,
    fontWeight: "600",
  },
  collectionFilterChipTextActive: {
    color: theme.COLORS.PURE_WHITE,
  },
  // Hàng grid collection.
  collectionRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
  },
  // Khối trạng thái chung (error/empty)
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 32,
  },
})));
