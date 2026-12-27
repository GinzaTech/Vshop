import { useDesignSystem } from "~/hooks/useDesignSystem";
// ===== Loading.tsx =====
// Component hiển thị màn hình loading với ActivityIndicator và thông báo tùy chọn.
import { View } from "react-native";
import { ActivityIndicator, Text } from "react-native-paper";


/**
 * props – Props cho Loading
 * msg: thông báo tùy chọn hiển thị bên dưới spinner (nếu có)
 */
interface props {
  msg?: string;
}

/**
 * Loading – Component chính hiển thị màn hình loading
 * Full màn hình (flex:1), căn giữa, nền BACKGROUND
 * Hiển thị ActivityIndicator màu ACCENT, size large
 * Nếu có msg, hiển thị text bên dưới spinner
 *
 * @param msg – Thông báo tuỳ chọn hiển thị dưới spinner.
 * @returns View full màn hình với spinner (+ text tuỳ chọn).
 */
export default function Loading({ msg }: props) {
  const designTheme = useDesignSystem();
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: designTheme.COLORS.BACKGROUND,
      }}
    >
      <ActivityIndicator animating={true} color={designTheme.COLORS.ACCENT} size="large" />
      {msg && (
        <Text style={{ marginTop: 10, color: designTheme.COLORS.TEXT_PRIMARY }}>{msg}</Text>
      )}
    </View>
  );
}
