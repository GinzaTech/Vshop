import { getTierBadge } from "~/utils/tier-badge";
import { useThemeValue, useDesignSystem } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";

import { CachedImage as Image, type CachedImageProps } from "~/components/CachedImage";
import ContentCardTouchable from "~/components/ui/ContentCardTouchable";

import { FALLBACK_IMAGE, type EquippedWeapon } from "~/components/GalleryProfile";
import { styles } from "~/features/profile/profile-screen.styles";
import { formatUpgradeLevel } from "~/features/profile/profile-loadout";
import { getContentTierVisual } from "~/utils/content-tier";

export interface CompactProfileSkinCardProps {
  weapon: EquippedWeapon;   // Vũ khí cần hiển thị
  width: number;            // Chiều rộng của card
  disabled?: boolean;       // Disable tương tác?
  onPress?: () => void;     // Callback khi nhấn
  imagePriority?: CachedImageProps["priority"];
}

/**
 * CompactProfileSkinCard — Card hiển thị skin vũ khí dạng nhỏ gọn.
 *
 * Memoized với React.memo để tránh re-render không cần thiết.
 *
 * Hiển thị:
 * - Badge tier (màu sắc theo content tier).
 * - Badge upgrade level (nếu có).
 * - Ảnh skin.
 * - Tên vũ khí + tên skin.
 *
 * Nếu có onPress, dùng ContentCardTouchable. Nếu không, dùng View có accessibility.
 *
 * @returns {JSX.Element} Card skin nhỏ gọn.
 */
export const CompactProfileSkinCard = React.memo(function CompactProfileSkinCard({
                                                                            weapon,
                                                                            width,
                                                                            disabled = false,
                                                                            onPress,
                                                                            imagePriority = "low",
                                                                          }: CompactProfileSkinCardProps) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedPresentationStyles = useThemeValue(presentationStyles);
  const tier = getContentTierVisual(
      weapon.contentTierUuid,
      weapon.contentTierName
  );
  const tierBadge = getTierBadge(tier, designTheme.dark);
  const upgradeLabel = formatUpgradeLevel(weapon);
  const cardStyle = [
    themedStyles.profileSkinCard,
    themedPresentationStyles.contentCard,
    {
      width,
      borderColor: tier.border,
    },
  ];
  const content = (
      <>
        <View
            style={[
              themedStyles.profileSkinVisual,
              Platform.OS !== "web" && phoneStyles.frame,
              {
                backgroundColor: tier.cardBackground,
                borderBottomColor: tier.border,
              },
            ]}
        >
          <View style={themedStyles.profileSkinBadgeRow}>
            {/* Tier and level have their own row so labels never cover artwork. */}
            <View
                style={[
                  themedStyles.profileSkinTierBadge,
                  { backgroundColor: tierBadge.backgroundColor },
                ]}
            >
              <Text
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                  numberOfLines={1}
                  style={[themedStyles.profileSkinTierText, { color: tierBadge.color }]}
              >
                {(weapon.contentTierName || tier.label).toUpperCase()}
              </Text>
            </View>
            {upgradeLabel ? (
                <View style={themedStyles.profileSkinLevelBadge}>
                  <Text style={themedStyles.profileSkinLevelText}>{upgradeLabel}</Text>
                </View>
            ) : null}
          </View>
          <View style={themedStyles.profileSkinImageStage}>
            <Image
                cacheId={`skin-image:${
                    weapon.chromaId || weapon.skinLevelId || weapon.skinId
                }:profile-card-v2`}
                source={weapon.image ? { uri: weapon.image } : FALLBACK_IMAGE}
                style={[themedStyles.profileSkinImage, Platform.OS !== "web" && phoneStyles.artwork]}
                contentPosition="center"
                contentFit="contain"
                cachePolicy="memory-disk"
                priority={imagePriority}
                recyclingKey={weapon.skinId || weapon.weaponId}
            />
          </View>
        </View>

        {/* Tên vũ khí + skin */}
        <View style={themedStyles.profileSkinContent}>
          <Text style={themedStyles.profileSkinWeaponName} numberOfLines={1}>
            {weapon.weaponName}
          </Text>
          <Text style={[themedStyles.profileSkinName, disabled && themedPresentationStyles.disabledName]}>
            {weapon.skinName}
          </Text>
        </View>
      </>
  );

  if (onPress) {
    return (
        <ContentCardTouchable
            accessibilityRole="button"
            accessibilityLabel={`${weapon.weaponName}, ${weapon.skinName}`}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            style={cardStyle}
        >
          {content}
        </ContentCardTouchable>
    );
  }

  return (
      <View
          accessible
          accessibilityLabel={`${weapon.weaponName}, ${weapon.skinName}`}
          style={cardStyle}
      >
        {content}
      </View>
  );
});

const presentationStyles = createThemeValue((theme) => (StyleSheet.create({
  contentCard: {
    minHeight: 48,
    backgroundColor: theme.GLASS_MATERIAL.surface,
    borderColor: theme.GLASS_MATERIAL.border,
  },
  disabledName: { color: theme.COLORS.TEXT_TERTIARY },
})));

// Keep the minimum frame height from widening narrow cards via aspectRatio.
const phoneStyles = StyleSheet.create({
  frame: { width: "100%", maxWidth: "100%", alignSelf: "center" },
  artwork: { width: "86%", height: "86%", alignSelf: "center" },
});
