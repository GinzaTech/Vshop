// ===== Countdown.tsx =====
// Component hiển thị đồng hồ đếm ngược (countdown timer) từ một timestamp đến hiện tại.
import { StyleProp, Text, TextStyle, View, ViewStyle } from "react-native";
import { useEffect, useState } from "react";
import AppIcon from "~/components/ui/AppIcon";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { formatBundleCountdown } from "~/utils/bundle-display";

// Interface định nghĩa props cho Countdown component
// timestamp: mốc thời gian đích (ms) để đếm ngược đến
// color: màu chữ, mặc định COLORS.TEXT_PRIMARY
// compact: chế độ hiển thị rút gọn (chỉ ngày + giờ) nếu true
// format: "default" | "compact" | "bundle" — "bundle" dùng formatBundleCountdown
//         ("21d 06:04:27" / "Ended") cho bundle detail card
// showIcon: có hiển thị icon đồng hồ hay không, mặc định true
// iconSize: kích thước icon, mặc định 15
// containerStyle: style tùy chỉnh cho container
// textStyle: style tùy chỉnh cho text
interface props {
  timestamp: number;
  color?: string;
  compact?: boolean;
  format?: "default" | "compact" | "bundle";
  endedLabel?: string;
  showIcon?: boolean;
  iconSize?: number;
  containerStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

/**
 * formatCountdown – Hàm thuần túy tính toán và format thời gian đếm ngược
 * @param timestamp – Mốc thời gian đích (ms)
 * @param now – Thời gian hiện tại (ms), mặc định là Date.now()
 * @param compact – Nếu true và còn > 0 ngày, hiển thị dạng "Xd YYh" thay vì đầy đủ
 * @returns Chuỗi định dạng "d:hh:mm:ss" hoặc "hh:mm:ss" hoặc "Xd YYh" (compact)
 */
export function formatCountdown(
  timestamp: number,
  now = new Date().getTime(),
  compact = false
) {
  // diff: khoảng cách thời gian còn lại (ms), không âm
  const diff = Math.max(0, timestamp - now);
  // days: số ngày còn lại
  const days = Math.floor(diff / 1000 / 60 / 60 / 24);
  // hours: số giờ còn lại (sau khi trừ ngày)
  const hours = Math.floor(
    (diff - days * 1000 * 60 * 60 * 24) / 1000 / 60 / 60
  );
  // minutes: số phút còn lại (sau khi trừ ngày và giờ)
  const minutes = Math.floor(
    (diff - days * 1000 * 60 * 60 * 24 - hours * 1000 * 60 * 60) / 1000 / 60
  );
  // seconds: số giây còn lại (sau khi trừ ngày, giờ, phút)
  const seconds = Math.floor(
    (diff -
      days * 1000 * 60 * 60 * 24 -
      hours * 1000 * 60 * 60 -
      minutes * 1000 * 60) /
      1000
  );

  // Nếu ở chế độ compact và còn ngày, hiển thị "Xd YYh"
  if (compact && days > 0) {
    return `${days}d ${hours.toString().padStart(2, "0")}h`;
  }

  // Nếu còn ngày: định dạng "d:hh:mm:ss"
  // Nếu không còn ngày: định dạng "hh:mm:ss"
  return days > 0
    ? `${days}:${hours.toString().padStart(2, "0")}:${minutes
        .toString()
        .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
    : `${hours.toString().padStart(2, "0")}:${minutes
        .toString()
        .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Countdown – Component chính, hiển thị đồng hồ đếm ngược tự động cập nhật
 * mỗi giây. Icon đồng hồ tuỳ chọn + text đã format bởi formatCountdown.
 *
 * @param timestamp – Mốc thời gian đích (ms).
 * @param color – Màu chữ/icon, mặc định COLORS.TEXT_PRIMARY.
 * @param compact – Chế độ rút gọn (font nhỏ hơn + format ngắn).
 * @param format – "default" | "compact" | "bundle"; "bundle" hiển thị
 *                 "Xd HH:MM:SS"/"Ended" cho bundle detail card.
 * @param endedLabel – Nhãn localized khi bundle đã hết hạn.
 * @param showIcon – Hiển thị icon đồng hồ, mặc định true.
 * @param iconSize – Kích thước icon, mặc định 15.
 * @param containerStyle – Style ghi đè container.
 * @param textStyle – Style ghi đè text.
 * @returns View row chứa icon (tuỳ chọn) + text đếm ngược.
 *
 * Side effects: setInterval 1 giây cập nhật state diff; cleanup
 * clearInterval khi unmount hoặc timestamp đổi.
 */
export default function Countdown({
  timestamp,
  color: providedColor,
  compact = false,
  format = "default",
  endedLabel,
  showIcon = true,
  iconSize = 15,
  containerStyle,
  textStyle,
}: props) {
  const { COLORS } = useDesignSystem();
  const color = providedColor ?? COLORS.TEXT_PRIMARY;
  // diff: state lưu khoảng thời gian còn lại (ms), khởi tạo = max(0, timestamp - now)
  const [diff, setDiff] = useState(Math.max(0, timestamp - new Date().getTime()));

  // useEffect: Cập nhật diff ban đầu và thiết lập interval 1 giây để cập nhật
  // Dependencies: [timestamp] - chỉ chạy lại khi timestamp thay đổi
  // Cleanup: clearInterval khi component unmount hoặc timestamp thay đổi
  useEffect(() => {
    setDiff(Math.max(0, timestamp - new Date().getTime()));

    const interval = setInterval(() => {
      setDiff(Math.max(0, timestamp - new Date().getTime()));
    }, 1000);

    return () => clearInterval(interval);
  }, [timestamp]);

  return (
    // Container: flex row, căn giữa theo chiều dọc
    <View
      style={[
        {
        flexDirection: "row",
        alignItems: "center",
        },
        containerStyle,
      ]}
    >
      {/* Icon đồng hồ, chỉ hiển thị nếu showIcon = true */}
      {showIcon ? (
        <View style={{ marginRight: 3 }}>
          <AppIcon
            name="timer"
            size={iconSize}
            color={color}
            decorative
          />
        </View>
      ) : null}
      {/* Text hiển thị thời gian đếm ngược đã format */}
      <Text
        style={[
          {
            fontSize: compact ? 11 : 13,
            fontFamily: "SignalMono",
            color,
          },
          textStyle,
        ]}
      >
        {format === "bundle"
          ? (diff <= 0 && endedLabel
            ? endedLabel
            : formatBundleCountdown(new Date().getTime() + diff))
          : formatCountdown(new Date().getTime() + diff, new Date().getTime(), compact)}
      </Text>
    </View>
  );
}
