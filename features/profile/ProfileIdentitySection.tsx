import { SignalTouch } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { CachedImage as Image } from "~/components/CachedImage";
import AppIcon from "~/components/ui/AppIcon";
import ContentCardTouchable from "~/components/ui/ContentCardTouchable";
import { FALLBACK_IMAGE } from "~/components/GalleryProfile";

import { styles } from "./profile-screen.styles";
import type { ProfileEquipmentSectionsProps } from "./ProfileEquipmentSections";

const presentationStyles = createThemeValue((theme) => (StyleSheet.create({
  featuredInfo: { backgroundColor: theme.GLASS_MATERIAL.denseSurface },
  identityAction: { minHeight: 48 },
})));

/**
 * ProfileIdentitySection – Section danh tính: ảnh player card (bấm mở picker),
 * tên card (sửa) và khẩu hiệu/title (sửa).
 * @param {IdentityDetails | null} identityDetails - Dữ liệu identity đã enrich;
 *   null → section ẩn hoàn toàn.
 * @param {Function} onOpenIdentityPicker - Mở picker "player-card"|"player-title".
 * @param {TFunction} t - Hàm dịch i18next.
 * @returns {JSX.Element | null} Section identity hoặc null nếu không có dữ liệu.
 */
export function ProfileIdentitySection({
  identityDetails,
  onOpenIdentityPicker,
  t,
}: Pick<
  ProfileEquipmentSectionsProps,
  "identityDetails" | "onOpenIdentityPicker" | "t"
>) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedPresentationStyles = useThemeValue(presentationStyles);
  if (!identityDetails) return null;

  return (
    <View style={themedStyles.section}>
      <View style={[themedStyles.identityContainer, { backgroundColor: designTheme.GLASS_MATERIAL.surface, borderColor: designTheme.GLASS_MATERIAL.border }]}>
        <ContentCardTouchable
          accessibilityRole="button"
          accessibilityLabel={t("equip_page.identity.card_picker_title", {
            defaultValue: "Chọn ảnh đại diện",
          })}
          onPress={() => onOpenIdentityPicker("player-card")}
          style={themedStyles.identityImageFrame}
        >
          <Image
            cacheId={`player-card:${identityDetails.cardId}:display-icon`}
            source={
              identityDetails.cardArt
                ? { uri: identityDetails.cardArt }
                : FALLBACK_IMAGE
            }
            style={themedStyles.identityImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            priority="high"
            recyclingKey={identityDetails.cardArt}
          />
          <View style={themedStyles.identityLevelBadge}>
            <AppIcon
              color={designTheme.COLORS.PURE_WHITE}
              decorative
              name="rank"
              size={13}
            />
            <Text style={themedStyles.identityLevelText}>{identityDetails.level}</Text>
          </View>
        </ContentCardTouchable>
        <View style={[themedStyles.identityInfo, themedPresentationStyles.featuredInfo]}>
          <SignalTouch
            accessibilityRole="button"
            accessibilityLabel={`${t("equip_page.identity.card_picker_title", {
              defaultValue: "Chọn ảnh đại diện",
            })}, ${identityDetails.cardName || t("equip_page.identity.card_fallback")}`}
            activeOpacity={0.75}
            onPress={() => onOpenIdentityPicker("player-card")}
            style={[themedStyles.identityCardNameRow, themedPresentationStyles.identityAction]}
          >
            <Text
              style={[themedStyles.identityTitle, { color: designTheme.COLORS.TEXT_PRIMARY }]}
              numberOfLines={2}
            >
              {identityDetails.cardName ||
                t("equip_page.identity.card_fallback")}
            </Text>
            <AppIcon
              decorative
              name="edit"
              size={16}
              color={designTheme.COLORS.TEXT_SECONDARY}
            />
          </SignalTouch>
          <SignalTouch
            accessibilityRole="button"
            accessibilityLabel={`${t("equip_page.identity.motto", {
              defaultValue: "Khẩu hiệu",
            })}, ${identityDetails.titleName || t("equip_page.identity.title_fallback")}`}
            activeOpacity={0.75}
            onPress={() => onOpenIdentityPicker("player-title")}
            style={themedStyles.identityTitleAction}
          >
            <View style={themedStyles.identityActionText}>
              <Text style={themedStyles.identityActionLabel}>
                {t("equip_page.identity.motto", {
                  defaultValue: "Khẩu hiệu",
                })}
              </Text>
              <Text
                style={[
                  themedStyles.identityActionValue,
                  { color: designTheme.COLORS.TEXT_PRIMARY },
                ]}
                numberOfLines={2}
              >
                {identityDetails.titleName ||
                  t("equip_page.identity.title_fallback")}
              </Text>
            </View>
            <AppIcon
              decorative
              name="forward"
              size={18}
              color={designTheme.COLORS.TEXT_SECONDARY}
            />
          </SignalTouch>
        </View>
      </View>
    </View>
  );
}
