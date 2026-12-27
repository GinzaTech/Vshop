import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== CompactPlayerProfileCard.tsx – Nội dung card hồ sơ thu gọn =====
// Dùng trong hero morph của ProfileScreen. Component chỉ dựng nội dung;
// bề mặt, viền và animation do khung hero sở hữu để hai trạng thái thật sự
// dùng chung một card thay vì cross-fade giữa hai card tách rời.

import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { CachedImage as Image } from "~/components/CachedImage";
import AppIcon from "~/components/ui/AppIcon";
import { RADIUS, SPACING } from "~/constants/DesignSystem";

type CompactPlayerProfileCardProps = {
  avatarCacheId?: string;
  avatarUrl?: string | null;
  level: number | null;
  name: string;
  regionLabel: string;
  synced: boolean;
  tag: string;
};

/**
 * CompactPlayerProfileCard – Nội dung hồ sơ ngang khi hero đã thu gọn:
 * tên/tag và metadata ở trái, avatar tròn ở phải.
 */
export function CompactPlayerProfileCard({
  avatarCacheId,
  avatarUrl,
  level,
  name,
  regionLabel,
  synced,
  tag,
}: CompactPlayerProfileCardProps) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const avatarInitial = (name || "V").slice(0, 1).toUpperCase();

  return (
    <View style={themedStyles.container}>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={themedStyles.watermark}
      >
        V
      </Text>

      <View style={themedStyles.infoBlock}>
        <View style={themedStyles.nameRow}>
          <Text numberOfLines={1} style={themedStyles.name}>
            {name || "--"}
          </Text>
          {tag ? (
            <View style={themedStyles.tagChip}>
              <Text style={themedStyles.tagText}>{tag}</Text>
            </View>
          ) : null}
        </View>

        <View style={themedStyles.metaRow}>
          <View style={themedStyles.metaChip}>
            <AppIcon
              color={designTheme.COLORS.TEXT_TERTIARY}
              decorative
              name="rank"
              size={12}
            />
            <Text numberOfLines={1} style={themedStyles.metaText}>
              Cấp {level ?? "--"}
            </Text>
          </View>
          <View style={themedStyles.metaChip}>
            <AppIcon
              color={designTheme.COLORS.TEXT_TERTIARY}
              decorative
              name="region"
              size={12}
            />
            <Text numberOfLines={1} style={themedStyles.metaText}>
              {regionLabel || "VAL"}
            </Text>
          </View>
          <View style={themedStyles.metaChip}>
            <View
              style={[
                themedStyles.syncDot,
                {
                  backgroundColor: synced
                    ? designTheme.COLORS.SUCCESS
                    : designTheme.COLORS.TEXT_TERTIARY,
                },
              ]}
            />
            <Text numberOfLines={1} style={themedStyles.metaText}>
              {synced ? "Đã đồng bộ" : "Chưa đồng bộ"}
            </Text>
          </View>
        </View>
      </View>

      <View style={themedStyles.avatarRing}>
        {avatarUrl ? (
          <Image
            accessibilityLabel={`Ảnh đại diện của ${name}`}
            cacheId={avatarCacheId}
            cachePolicy="memory-disk"
            contentFit="cover"
            priority="high"
            recyclingKey={avatarUrl}
            source={{ uri: avatarUrl }}
            style={themedStyles.avatarImage}
          />
        ) : (
          <View style={themedStyles.avatarFallback}>
            <Text style={themedStyles.avatarInitial}>{avatarInitial}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    overflow: "hidden",
  },
  watermark: {
    position: "absolute",
    right: 30,
    top: -24,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 112,
    fontWeight: "800",
    opacity: 0.04,
  },
  infoBlock: {
    flex: 1,
    minWidth: 0,
    gap: SPACING.xxs,
  },
  nameRow: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },
  name: {
    flexShrink: 1,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 16,
    fontWeight: "800",
  },
  tagChip: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SELECTED,
  },
  tagText: {
    color: theme.COLORS.ON_SELECTED,
    fontSize: 9,
    fontWeight: "600",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: SPACING.xxs,
  },
  metaChip: {
    minWidth: 0,
    maxWidth: "100%",
    height: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xxs,
    paddingHorizontal: 7,
    borderRadius: RADIUS.chip,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  metaText: {
    flexShrink: 1,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 10,
    fontWeight: "600",
  },
  syncDot: { width: 6, height: 6, borderRadius: RADIUS.chip },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: RADIUS.chip,
    borderWidth: 2,
    borderColor: theme.COLORS.SIGNAL_TEXT,
    overflow: "hidden",
    backgroundColor: theme.COLORS.SELECTED,
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    color: theme.COLORS.ON_SELECTED,
    fontSize: 24,
    fontWeight: "800",
  },
})));
