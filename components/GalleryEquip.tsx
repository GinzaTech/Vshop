import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== GalleryEquip.tsx =====
// Component hiển thị một item trong thư viện equipment (phụ kiện).
// Hỗ trợ 4 loại: buddies (vật phẩm treo vũ khí), sprays (hình xăm), cards (thẻ người chơi), titles (danh hiệu).
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  buildEquipDisplayList,
  getEquipmentImage,
  type EquipmentSectionKey,
} from "./popups/equipHelpers";
import { RADIUS } from "~/constants/DesignSystem";
import { CachedImage as Image } from "~/components/CachedImage";
import AppIcon from "~/components/ui/AppIcon";
import type { AppIconName } from "~/components/ui/app-icon-registry";
import { useTranslation } from "~/hooks/useAppTranslation";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";

// EquipmentDisplayItem: Kiểu item hiển thị, suy ra từ buildEquipDisplayList
// (id, displayName, subtitle, item gốc, section)
type EquipmentDisplayItem = ReturnType<
  typeof buildEquipDisplayList
>[number];

// UUID_PATTERN: Regex nhận diện displayName là UUID thuần → dùng tên section
// làm tên hiển thị thay vì chuỗi UUID vô nghĩa
const UUID_PATTERN =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

// SECTION_VISUALS: Map section → nhãn i18n + semantic AppIcon
// dùng cho category chip trên card; fallback về "buddies" nếu section lạ
type SectionVisual = {
  labelKey: string;
  icon: AppIconName;
};

const SECTION_VISUALS = {
  buddies: {
    labelKey: "equip_gallery.labels.buddies",
    icon: "bundle",
  },
  sprays: {
    labelKey: "equip_gallery.labels.sprays",
    icon: "imageGrid",
  },
  cards: {
    labelKey: "equip_gallery.labels.cards",
    icon: "account",
  },
  titles: {
    labelKey: "equip_gallery.labels.titles",
    icon: "edit",
  },
} as const satisfies Record<EquipmentSectionKey, SectionVisual>;

function getSectionVisual(section: EquipmentSectionKey): SectionVisual {
  switch (section) {
    case "sprays":
      return SECTION_VISUALS.sprays;
    case "cards":
      return SECTION_VISUALS.cards;
    case "titles":
      return SECTION_VISUALS.titles;
    case "buddies":
    default:
      return SECTION_VISUALS.buddies;
  }
}

// GalleryEquipComponent: Component nội bộ hiển thị một card equipment
// data: dữ liệu item (chứa section, id, displayName, ...)
// screenshotModeEnabled: flag chế độ screenshot (nếu true thì dùng ảnh fallback)
const GalleryEquipComponent = ({
  data,
  screenshotModeEnabled,
}: {
  data: EquipmentDisplayItem;
  screenshotModeEnabled: boolean;
}) => {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();

  const visual = getSectionVisual(data.section);
  const categoryLabel = t(visual.labelKey);
  const rawDisplayName =
    typeof data.displayName === "string" ? data.displayName.trim() : "";
  const displayName =
    rawDisplayName && !UUID_PATTERN.test(rawDisplayName)
      ? rawDisplayName
      : categoryLabel;
  const rawSubtitle =
    typeof data.subtitle === "string" ? data.subtitle.trim() : "";
  const subtitle = /::|_/.test(rawSubtitle) ? "" : rawSubtitle;
  const isTitle = data.section === "titles";

  const imageSource = React.useMemo(() => {
    const icon = getEquipmentImage(data);

    if (icon && !screenshotModeEnabled) {
      return { uri: icon };
    }

    return require("~/assets/images/noimage.png");
  }, [data, screenshotModeEnabled]);

  return (
    <View style={themedStyles.container}>
      <View
        style={themedStyles.card}
        accessible
        accessibilityLabel={`${categoryLabel}: ${displayName}`}
      >
        <View
          style={[
            themedStyles.visualFrame,
            data.section === "cards" && themedStyles.cardVisualFrame,
            isTitle && themedStyles.titleVisualFrame,
          ]}
        >
          {isTitle ? (
            <Text style={themedStyles.titleArtwork} numberOfLines={3}>
              {subtitle || displayName}
            </Text>
          ) : (
            <Image
              cacheId={`equipment:${data.section}:${data.id}:display`}
              source={imageSource}
              style={themedStyles.cover}
              contentFit={data.section === "cards" ? "cover" : "contain"}
              cachePolicy="memory-disk"
              priority="low"
              transition={0}
              recyclingKey={data.id}
            />
          )}

          <View style={themedStyles.categoryChip}>
            <AppIcon
              name={visual.icon}
              size={13}
              color={designTheme.COLORS.PURE_WHITE}
              decorative
            />
            <Text
              style={[
                themedStyles.categoryLabel,
                data.section === "cards" && themedStyles.categoryLabelCompact,
              ]}
              numberOfLines={1}
            >
              {categoryLabel}
            </Text>
          </View>
        </View>

        <View style={themedStyles.content}>
          <Text style={themedStyles.eyebrow} numberOfLines={1}>
            {categoryLabel}
          </Text>
          <Text style={themedStyles.title} numberOfLines={2}>
            {displayName}
          </Text>
          {subtitle ? (
            <View style={themedStyles.metaRow}>
              <Text style={themedStyles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

// StyleSheet: Định nghĩa các style cho GalleryEquip
const styles = createThemeValue((theme) => (StyleSheet.create({
  container: {
    flex: 1,          // Chiếm không gian có sẵn
    margin: 6,        // Khoảng cách giữa các card
  },
  card: {
    ...resolveThemeValue(FLAT_CARD_STYLE, theme.mode),
    flex: 1,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    overflow: "hidden",
  },
  cover: {
    width: "100%",
    height: "100%",
  },
  visualFrame: {
    width: "100%",
    aspectRatio: 1.45,
    borderBottomWidth: 1,
    borderColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    overflow: "hidden",
  },
  cardVisualFrame: {
    padding: 0,
  },
  titleVisualFrame: {
    backgroundColor: theme.COLORS.ACCENT_DEEP,
    paddingHorizontal: 18,
    paddingTop: 34,
  },
  titleArtwork: {
    color: theme.COLORS.PURE_WHITE,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 23,
    textAlign: "center",
  },
  categoryChip: {
    position: "absolute",
    left: 8,
    top: 8,
    maxWidth: "72%",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: theme.COLORS.PURE_BLACK,
  },
  categoryLabel: {
    flexShrink: 1,
    color: theme.COLORS.PURE_WHITE,
    fontSize: 9,
    fontWeight: "900",
  },
  categoryLabelCompact: {
    fontSize: 10,
    letterSpacing: 0,
  },
  content: {
    paddingHorizontal: 10,
    paddingTop: 9,
    paddingBottom: 10,
  },
  eyebrow: {
    marginBottom: 3,
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 10,
    fontWeight: "600",
  },
  title: {
    minHeight: 34,
    marginBottom: 8,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 17,
  },
  metaRow: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  subtitle: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 11,
    fontWeight: "700",
  },
})));

/**
 * GalleryEquip – Export memo hoá của GalleryEquipComponent với comparator tùy chỉnh.
 * So sánh nông theo các trường thực sự ảnh hưởng hiển thị (id, section,
 * displayName, subtitle) + screenshotModeEnabled; thay đổi ở các trường khác
 * của `data` không khiến card render lại (tối ưu FlatList lớn).
 *
 * @param prevProps – Props ở lần render trước.
 * @param nextProps – Props ở lần render kế tiếp.
 * @returns true nếu props tương đương (bỏ qua re-render), false nếu render lại.
 */
const GalleryEquip = React.memo(
  GalleryEquipComponent,
  (prevProps, nextProps) => {
    if (prevProps.screenshotModeEnabled !== nextProps.screenshotModeEnabled) {
      return false;
    }

    const prevData = prevProps.data;
    const nextData = nextProps.data;

    return (
      prevData.id === nextData.id &&
      prevData.section === nextData.section &&
      prevData.displayName === nextData.displayName &&
      prevData.subtitle === nextData.subtitle
    );
  }
);

export default GalleryEquip;
