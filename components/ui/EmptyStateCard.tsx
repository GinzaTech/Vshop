import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ====== EmptyStateCard – Thẻ hiển thị trạng thái rỗng (danh sách trống, chưa có dữ liệu) ======
// Dùng để thông báo cho người dùng biết rằng không có dữ liệu nào được tìm thấy,
// kèm theo tiêu đề, mô tả phụ và biểu tượng tuỳ chọn.

import React from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";

import { RADIUS } from "~/constants/DesignSystem";
import { FLAT_CARD_STYLE, LIQUID_GLASS_CARD_STYLE, LiquidGlassDecoration } from "./LiquidGlassSurface";

/**
 * Định nghĩa props cho EmptyStateCard.
 *
 * @param title    – Tiêu đề chính, bắt buộc (vd: "Chưa có món hàng nào").
 * @param subtitle – (tuỳ chọn) Dòng mô tả phụ bên dưới tiêu đề.
 * @param icon     – (tuỳ chọn) ReactNode dùng làm biểu tượng (icon, hình ảnh…).
 * @param centered – (mặc định false) Nếu true → layout chiếm toàn màn hình và căn giữa,
 *                  nếu false → layout dạng inline như một thẻ nhỏ.
 * @param style    – (tuỳ chọn) Style ghi đè khung ngoài.
 */
interface EmptyStateCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  centered?: boolean;
  style?: StyleProp<ViewStyle>;
  variant?: "glass" | "flat";
}

/**
 * EmptyStateCard Component
 *
 * - Khi `centered = false`: hiển thị thẻ có viền, nền SURFACE, bo góc 28px (dạng inline).
 * - Khi `centered = true`: chiếm toàn bộ không gian (flex: 1), căn giữa cả chiều dọc và ngang,
 *   nền dùng BACKGROUND thay vì SURFACE.
 * - Nếu có `icon`, icon được đặt trong một badge (hình tròn nhờ borderRadius = RADIUS.chip = 999).
 *
 * @param props – Xem interface EmptyStateCardProps.
 * @returns Một View chứa icon (nếu có), title, subtitle (nếu có).
 */
export default function EmptyStateCard({
  title,
  subtitle,
  icon,
  centered = false, // Mặc định là inline
  style,
  variant = "glass",
}: EmptyStateCardProps) {
  const themedStyles = useThemeValue(styles);
  const themedFLAT_CARD_STYLE = useThemeValue(FLAT_CARD_STYLE);
  return (
    // Chọn container dựa trên prop centered
    <View style={[centered ? themedStyles.centeredContainer : themedStyles.inlineContainer, style,
      variant === "flat" && themedFLAT_CARD_STYLE]}>
      {!centered && variant !== "flat" && <LiquidGlassDecoration radius={RADIUS.screen} />}
      {/* Nếu có icon, render trong iconBadge (hình tròn) */}
      {icon ? <View style={themedStyles.iconBadge}>{icon}</View> : null}
      {/* Tiêu đề chính */}
      <Text style={themedStyles.title}>{title}</Text>
      {/* Subtitle – chỉ render khi có giá trị */}
      {subtitle ? <Text style={themedStyles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

/**
 * StyleSheet định nghĩa giao diện cho EmptyStateCard.
 *
 * inlineContainer:
 *   - Thẻ nhỏ gọn, padding 24px, bo góc 28px, nền SURFACE, viền 1px BORDER.
 *   - Phù hợp để đặt trong danh sách hoặc section.
 *
 * centeredContainer:
 *   - Chiếm toàn bộ không gian (flex: 1), căn giữa nội dung.
 *   - Nền BACKGROUND (xám nhạt) thay vì SURFACE, padding 28px.
 *   - Phù hợp làm màn hình trống toàn trang.
 *
 * iconBadge:
 *   - Hình tròn (76x76, borderRadius chip = 999), nền SURFACE, viền 1px.
 *   - marginBottom 18px để tách biệt với tiêu đề.
 *
 * title:
 *   - Font 20px, bold 700, màu TEXT_PRIMARY, căn giữa.
 *
 * subtitle:
 *   - MarginTop 8px, căn giữa, màu TEXT_SECONDARY (xám).
 */
const styles = createThemeValue((theme) => (StyleSheet.create({
  inlineContainer: {
    ...resolveThemeValue(LIQUID_GLASS_CARD_STYLE, theme.mode),
    padding: 24,
    borderRadius: RADIUS.screen,
    borderWidth: 1,
  },
  centeredContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  iconBadge: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.SURFACE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: theme.COLORS.TEXT_PRIMARY,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    textAlign: "center",
    color: theme.COLORS.TEXT_SECONDARY,
  },
})));
