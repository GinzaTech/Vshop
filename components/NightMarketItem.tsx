import { SignalPress } from "~/components/ui/SignalPress";
import { getTierBadge } from "~/utils/tier-badge";
import { useThemeValue, useDesignSystem } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== NightMarketItem.tsx =====
// Component hiển thị một item trong Night Market (chợ đêm) - nơi bán skin giảm giá.
// Hiển thị: ảnh, tên, loại vũ khí, badge tier, % giảm giá, giá gốc và giá đã giảm.
import React from "react";
import { useTranslation } from "~/hooks/useAppTranslation";
import OwnedItemOverlay from "~/components/ui/OwnedItemOverlay";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { CachedImage as Image } from "~/components/CachedImage";

import CurrencyIcon from "./CurrencyIcon";
import { useMediaPopupStore } from "./popups/MediaPopup";
import { RADIUS } from "~/constants/DesignSystem";
import { useFeatureStore } from "~/hooks/useFeatureStore";
import { getContentTierVisual } from "~/utils/content-tier";
import { getDisplayIconUri } from "~/utils/misc";
import { buildSkinPreviewMedia } from "~/utils/skin-preview";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";
import { getNightMarketArtHeight } from "~/utils/night-market-layout";

// Props cho NightMarketItem
// item: đối tượng NightMarketItem (chứa thông tin skin, giá, discount)
// width: chiều rộng cố định của card (được tính từ bên ngoài)
interface NightMarketItemProps {
  item: NightMarketItem;
  width: number;
  cardHeight?: number;
  owned?: boolean;
}

/**
 * NightMarketItem – Component card một skin trong Night Market.
 * Hiển thị: khung ảnh (badge tier + badge giảm giá), loại vũ khí, tên,
 * giá đã giảm (kèm icon VP) và giá gốc gạch ngang. Nhấn card mở popup
 * preview media của level và chroma skin (disabled nếu không có media).
 *
 * @param item – Dữ liệu item Night Market (skin, giá, % giảm).
 * @param width – Chiều rộng cố định của card (tính từ bên ngoài).
 * @returns Pressable card Night Market.
 *
 * Side effects: không có timer/subscription; mở popup qua store.
 */
export default function NightMarketItem({ item, width, cardHeight, owned = false }: NightMarketItemProps) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedFLAT_CARD_STYLE = useThemeValue(FLAT_CARD_STYLE);
  // Hook dịch thuật i18n
  const { t } = useTranslation();
  // showMediaPopup: hàm từ MediaPopup store để mở popup xem media
  const showMediaPopup = useMediaPopupStore((state) => state.showMediaPopup);
  // screenshotModeEnabled: flag chế độ screenshot từ FeatureStore
  const screenshotModeEnabled = useFeatureStore(
    (state) => state.screenshotModeEnabled
  );
  // tier: thông tin visual của content tier (màu sắc, nhãn)
  const tier = getContentTierVisual(item.contentTierUuid);
  const tierBadge = getTierBadge(tier, designTheme.dark);
  const [contentHeight, setContentHeight] = React.useState(0);
  const artHeight = getNightMarketArtHeight(width, cardHeight, contentHeight);
  // Resolve both axes explicitly: Yoga can derive a narrower width from an
  // aspect ratio when the measured fit budget reduces the frame height.
  const artworkWidth = Math.max(0, width - 2);
  const measureContent = React.useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const measuredHeight = Math.ceil(layout.height);
    if (measuredHeight > 0) setContentHeight((current) => current === measuredHeight ? current : measuredHeight);
  }, []);

  // imageSource: useMemo tính toán nguồn ảnh skin
  // Dùng getDisplayIconUri, fallback về noimage nếu không có hoặc đang screenshot mode
  const imageSource = React.useMemo(() => {
    const uri = getDisplayIconUri(item);

    if (uri && !screenshotModeEnabled) {
      return { uri };
    }

    return require("~/assets/images/noimage.png");
  }, [item, screenshotModeEnabled]);

  // Helper chung giữ level/chroma thật và metadata ảnh/video của skin.
  const mediaEntries = React.useMemo(
    () => buildSkinPreviewMedia(item),
    [item]
  );

  // weaponType: useMemo xác định loại vũ khí dựa vào tên displayName
  // Dùng danh sách weaponTypes để match, sau đó phân loại vào nhóm category
  // Trả về: tên category đã dịch (VD: "Melee Weapons", "Sidearm", "SMG", ...)
  const weaponType = React.useMemo(() => {
    const lowerName = item.displayName.toLowerCase();
    const weaponTypes = [
      "Knife",
      "Melee",
      "Classic",
      "Shorty",
      "Frenzy",
      "Ghost",
      "Sheriff",
      "Stinger",
      "Spectre",
      "Bucky",
      "Judge",
      "Bulldog",
      "Guardian",
      "Phantom",
      "Vandal",
      "Marshal",
      "Outlaw",
      "Operator",
      "Ares",
      "Odin",
    ];
    const match = weaponTypes.find((name) =>
      lowerName.includes(name.toLowerCase())
    );

    // Phân loại dựa vào tên vũ khí tìm được
    if (match === "Knife" || match === "Melee") {
      return t("equip_page.categories.Melee Weapons");
    }
    if (["Classic", "Shorty", "Frenzy", "Ghost", "Sheriff"].includes(match ?? "")) {
      return t("equip_page.categories.Sidearm");
    }
    if (["Stinger", "Spectre"].includes(match ?? "")) {
      return t("equip_page.categories.SMG");
    }
    if (["Bucky", "Judge"].includes(match ?? "")) {
      return t("equip_page.categories.Shotgun");
    }
    if (["Bulldog", "Guardian", "Phantom", "Vandal"].includes(match ?? "")) {
      return t("equip_page.categories.Rifle");
    }
    if (["Marshal", "Outlaw", "Operator"].includes(match ?? "")) {
      return t("equip_page.categories.Sniper");
    }
    if (["Ares", "Odin"].includes(match ?? "")) {
      return t("equip_page.categories.Heavy");
    }

    return t("equip_page.categories.Other");
  }, [item.displayName, t]);

  // handlePress: Callback mở popup preview media khi nhấn vào card
  // Nếu có mediaEntries, mở popup với metadata đầy đủ của từng cấp skin.
  const handlePress = React.useCallback(() => {
    if (mediaEntries.length > 0) {
      showMediaPopup(mediaEntries, item.displayName);
    }
  }, [item.displayName, mediaEntries, showMediaPopup]);

  return (
    <SignalPress
      accessibilityRole="button"
      accessibilityLabel={owned ? `${item.displayName}, ${t("bundles_page.purchased")}` : item.displayName}
      // Disable nếu không có media để preview
      disabled={mediaEntries.length === 0}
      accessibilityState={{ disabled: mediaEntries.length === 0 }}
      onPress={handlePress}
      style={({ pressed }) => [
        themedStyles.card,
        themedFLAT_CARD_STYLE,
        { borderColor: tier.border, width },
        pressed && themedStyles.cardPressed,
      ]}
    >
      {/* Khung ảnh: chứa badge tier, badge giảm giá, và ảnh skin */}
      <View
        style={[
          themedStyles.imageFrame,
          { width: artworkWidth, height: artHeight ?? artworkWidth / 1.5 },
          {
            backgroundColor: tier.cardBackground,
            borderBottomColor: tier.border,
          },
        ]}
      >
        {/* Badge tier (VD: "DELUXE", "PREMIUM") ở góc trên bên trái */}
        <View style={[themedStyles.tierBadge, { backgroundColor: tierBadge.backgroundColor }]}>
          <Text style={[themedStyles.tierText, { color: tierBadge.color }]} numberOfLines={1}>
            {tier.label.toUpperCase()}
          </Text>
        </View>
        {/* Badge giảm giá (VD: "-35%") ở góc trên bên phải */}
        <View style={themedStyles.discountBadge}>
          <Text style={themedStyles.discountText}>-{item.discountPercent}%</Text>
        </View>
        {/* Ảnh skin */}
        <Image
          cacheId={`skin:${item.uuid}:display`}
          style={themedStyles.image}
          source={imageSource}
          contentFit="contain"
          cachePolicy="memory-disk"
          priority="normal"
          transition={0}
          recyclingKey={item.uuid}
        />
        {owned && <OwnedItemOverlay />}
      </View>

      {/* Nội dung: loại vũ khí, tên skin, hàng giá */}
      <View testID="night-market-item-content" onLayout={measureContent} style={themedStyles.content}>
        {/* Loại vũ khí */}
        <Text style={themedStyles.weaponTypeText} numberOfLines={1}>
          {weaponType}
        </Text>
        {/* Tên skin (tối đa 2 dòng) */}
        <Text style={themedStyles.title}>
          {item.displayName}
        </Text>

        {/* Hàng giá: giá đã giảm + icon VP + giá gốc (gạch ngang) */}
        <View style={themedStyles.priceRow}>
          {/* Badge giá sale: icon VP + số tiền giảm */}
          <View
            style={[
              themedStyles.salePriceWrapper,
              {
                backgroundColor: tierBadge.backgroundColor,
                borderColor: tier.border,
              },
            ]}
          >
            <CurrencyIcon
              icon="vp"
              style={[themedStyles.currencyIcon, { tintColor: tierBadge.color }]}
            />
            <Text style={[themedStyles.salePrice, { color: tierBadge.color }]}>
              {item.discountedPrice}
            </Text>
          </View>
          {/* Giá gốc (gạch ngang) */}
          <Text style={themedStyles.originalPrice}>{item.price}</Text>
        </View>
      </View>
    </SignalPress>
  );
}

// StyleSheet: Định nghĩa các style cho NightMarketItem
const styles = createThemeValue((theme) => (StyleSheet.create({
  card: {
    minHeight: 48,
    minWidth: 48,
    borderRadius: theme.MORE_GLASS_MATERIAL.radius,
    borderWidth: 1,
    overflow: "hidden",              // Giữ bo góc cho nội dung bên trong
  },
  cardPressed: {
    borderColor: theme.COLORS.VALORANT_RED,
  },
  content: {
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
  },
  currencyIcon: {
    width: 13,
    height: 13,
    marginRight: 4,                  // Khoảng cách giữa icon và giá
  },
  discountBadge: {
    backgroundColor: theme.COLORS.PURE_BLACK, // Nền đen
    borderRadius: RADIUS.sm,
    paddingHorizontal: 4,
    paddingVertical: 4,
    position: "absolute",            // Định vị góc trên bên phải
    right: 4,
    top: 4,
    zIndex: 1,                       // Trên layer ảnh
  },
  discountText: {
    color: theme.COLORS.PURE_WHITE,        // Chữ trắng
    fontSize: 10,
    fontWeight: "900",
  },
  image: {
    width: "100%",
    height: "100%",                  // Fill khung imageFrame
  },
  imageFrame: {
    width: "100%",
    alignSelf: "stretch",
    borderBottomWidth: 1,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",            // Để badge absolute định vị
  },
  originalPrice: {
    flexShrink: 1, maxWidth: "100%",
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 10,
    fontWeight: "600",
    textDecorationLine: "line-through", // Gạch ngang giá gốc
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between", // Wrap giá dài thay vì cắt chữ số.
    flexWrap: "wrap",
    gap: 6,
  },
  salePrice: {
    flexShrink: 1, minWidth: 0,
    fontSize: 14,
    fontWeight: "900",               // Siêu đậm cho giá khuyến mãi
  },
  salePriceWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 4,
    maxWidth: "100%",
    flexWrap: "wrap",
  },
  tierBadge: {
    borderRadius: RADIUS.sm,
    left: 4,                         // Góc trên bên trái
    maxWidth: "40%",
    paddingHorizontal: 4,
    paddingVertical: 4,
    position: "absolute",
    top: 4,
    zIndex: 1,
  },
  tierText: {
    fontSize: 9,
    fontWeight: "900",
  },
  title: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 16,
    minHeight: 32,                   // Tối thiểu 2 dòng
    marginBottom: 4,
  },
  weaponTypeText: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.COLORS.TEXT_SECONDARY,
    marginBottom: 3,
  },
})));
