import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
import React from "react";
import AppIcon from "~/components/ui/AppIcon";
import {
  resolveAppIconName,
  type AppIconName,
} from "~/components/ui/app-icon-registry";
import { useMotionPreference } from "~/hooks/useMotionPreference";
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import {
  MATCH_COLORS,
  MATCH_LAYOUT,
  MATCH_RADIUS,
  MATCH_SPACING,
} from "~/constants/MatchTheme";

const LEGACY_MATCH_STATE_ICON_ALIASES = {
  "alert-circle-outline": "error",
} as const satisfies Record<string, AppIconName>;

type LegacyMatchStateIconName = keyof typeof LEGACY_MATCH_STATE_ICON_ALIASES;

/** Adapter hẹp cho hai caller route cũ; giá trị lạ fail closed về `unknown`. */
const resolveMatchStateIcon = (value: unknown): AppIconName => {
  if (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(LEGACY_MATCH_STATE_ICON_ALIASES, value)
  ) {
    return LEGACY_MATCH_STATE_ICON_ALIASES[
      value as LegacyMatchStateIconName
    ];
  }

  return resolveAppIconName(value);
};

// Vòng lặp shimmer dùng chung — TẤT CẢ skeleton cùng interpolate từ MỘT giá trị
// Một shared native-driver loop duy nhất tránh tốn animation work cho từng
// component riêng lẻ.
const shimmerValue = new Animated.Value(0);
let shimmerLoop: Animated.CompositeAnimation | null = null;
let shimmerSubscriberCount = 0;

/**
 * useSharedShimmerLoop – Hook tham gia vòng lặp shimmer dùng chung (ref-count).
 * Chỉ start loop khi có ít nhất một skeleton mount (tránh chạy lúc module-level
 * trên Expo web SSR nơi requestAnimationFrame không tồn tại).
 *
 * @returns void (không trả giá trị)
 *
 * Side effects: tăng shimmerSubscriberCount; tạo và start Animated.loop
 * (1200ms, ease in-out, native driver trừ web) nếu chưa có; tôn trọng
 * Reduce Motion (không tham gia loop). Cleanup khi unmount: giảm counter,
 * khi về 0 thì stop + reset loop và shimmerValue.
 */
const useSharedShimmerLoop = () => {
  const reduceMotion = useMotionPreference();
  React.useEffect(() => {
    if (reduceMotion) return;
    shimmerSubscriberCount += 1;

    if (!shimmerLoop) {
      shimmerValue.setValue(0);
      shimmerLoop = Animated.loop(
        Animated.timing(shimmerValue, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        })
      );
      shimmerLoop.start();
    }

    return () => {
      shimmerSubscriberCount = Math.max(0, shimmerSubscriberCount - 1);
      if (shimmerSubscriberCount === 0) {
        shimmerLoop?.stop();
        shimmerLoop = null;
        shimmerValue.setValue(0);
      }
    };
  }, [reduceMotion]);
};

/**
 * MatchStatePanelProps – Props của MatchStatePanel (panel lỗi/rỗng).
 *
 * @param icon – Semantic icon hoặc alias lỗi hẹp của caller route hiện tại.
 * @param title – Tiêu đề trạng thái.
 * @param body – Mô tả chi tiết bên dưới tiêu đề.
 * @param primaryLabel – Nhãn nút hành động chính (VD: "Thử lại").
 * @param onPrimaryPress – Callback khi bấm nút chính.
 * @param secondaryLabel – (tuỳ chọn) Nhãn nút phụ (VD: "Quay lại").
 * @param onSecondaryPress – (tuỳ chọn) Callback nút phụ; cần đủ cả label
 *                           mới render nút.
 */
type MatchStatePanelProps = {
  icon: AppIconName | LegacyMatchStateIconName;
  title: string;
  body: string;
  primaryLabel: string;
  onPrimaryPress: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
};

/**
 * MatchStatePanel – Panel trạng thái (danh sách trống / lỗi tải).
 * Hiển thị icon, title, body và hàng nút hành động (primary + secondary tuỳ
 * chọn). Có accessibilityLiveRegion="polite" để screen reader đọc khi đổi.
 *
 * @param icon – Icon trạng thái.
 * @param title – Tiêu đề.
 * @param body – Mô tả.
 * @param primaryLabel – Nhãn nút chính.
 * @param onPrimaryPress – Callback nút chính.
 * @param secondaryLabel – Nhãn nút phụ (tuỳ chọn).
 * @param onSecondaryPress – Callback nút phụ (tuỳ chọn).
 * @returns View panel căn giữa với các nút hành động.
 */
export function MatchStatePanel({
  icon,
  title,
  body,
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
}: MatchStatePanelProps) {
  const themedStyles = useThemeValue(styles);
  const themedMATCH_COLORS = useThemeValue(MATCH_COLORS);
  return (
    <View style={themedStyles.statePanel} accessibilityLiveRegion="polite">
      <AppIcon
        name={resolveMatchStateIcon(icon)}
        size={34}
        color={themedMATCH_COLORS.textSecondary}
        decorative
      />
      <Text style={themedStyles.stateTitle}>{title}</Text>
      <Text style={themedStyles.stateBody}>{body}</Text>
      <View style={themedStyles.stateActions}>
        <SignalPress
          accessibilityRole="button"
          onPress={onPrimaryPress}
          style={({ pressed }) => [
            themedStyles.primaryButton,
            pressed && themedStyles.buttonPressed,
          ]}
        >
          <AppIcon
            name="retry"
            size={19}
            color={themedMATCH_COLORS.textPrimary}
            decorative
          />
          <Text style={themedStyles.primaryButtonText}>{primaryLabel}</Text>
        </SignalPress>
        {secondaryLabel && onSecondaryPress ? (
          <SignalPress
            accessibilityRole="button"
            onPress={onSecondaryPress}
            style={({ pressed }) => [
              themedStyles.secondaryButton,
              pressed && themedStyles.buttonPressed,
            ]}
          >
            <AppIcon
              name="back"
              size={19}
              color={themedMATCH_COLORS.textPrimary}
              decorative
            />
            <Text style={themedStyles.secondaryButtonText}>{secondaryLabel}</Text>
          </SignalPress>
        ) : null}
      </View>
    </View>
  );
}

/**
 * SkeletonBlock – Khối xám nhấp nháy dùng chung cho mọi skeleton.
 * Opacity interpolate từ shimmerValue dùng chung (0.4 → 0.85 → 0.4).
 *
 * @param style – ViewStyle xác định kích thước/bo góc của khối.
 * @returns Animated.View với opacity đồng bộ vòng lặp shimmer.
 */
const SkeletonBlock = ({ style }: { style: ViewStyle }) => {
  const themedStyles = useThemeValue(styles);
  const opacity = shimmerValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.4, 0.85, 0.4],
  });
  return <Animated.View style={[themedStyles.skeletonBlock, style, { opacity }]} />;
};

/**
 * MatchCardSkeleton – Skeleton mô phỏng một MatchCard: hàng trên (avatar,
 * dòng chữ, tỉ số, badge) + hàng 5 ô metric. Tham gia shimmer loop chung.
 *
 * @returns View skeleton có accessibilityLabel "Loading match".
 */
export const MatchCardSkeleton = React.memo(function MatchCardSkeleton() {
  const themedStyles = useThemeValue(styles);
  useSharedShimmerLoop();

  return (
    <View style={themedStyles.skeletonCard} accessibilityLabel="Loading match">
      <View style={themedStyles.skeletonTopRow}>
        <SkeletonBlock style={themedStyles.skeletonAvatar} />
        <View style={themedStyles.skeletonMain}>
          <SkeletonBlock style={themedStyles.skeletonShortLine} />
          <SkeletonBlock style={themedStyles.skeletonScore} />
          <SkeletonBlock style={themedStyles.skeletonLongLine} />
        </View>
        <SkeletonBlock style={themedStyles.skeletonBadge} />
      </View>
      <View style={themedStyles.skeletonMetrics}>
        {Array.from({ length: 5 }, (_, index) => (
          <SkeletonBlock key={index} style={themedStyles.skeletonMetric} />
        ))}
      </View>
    </View>
  );
});

/**
 * MatchListSkeleton – Skeleton cả danh sách: khối "ngày" + 4 MatchCardSkeleton.
 * Tham gia shimmer loop chung.
 *
 * @returns View chứa dãy skeleton của màn hình lịch sử trận.
 */
export function MatchListSkeleton() {
  const themedStyles = useThemeValue(styles);
  useSharedShimmerLoop();

  return (
    <View style={themedStyles.skeletonList}>
      <SkeletonBlock style={themedStyles.skeletonDay} />
      {Array.from({ length: 4 }, (_, index) => (
        <MatchCardSkeleton key={index} />
      ))}
    </View>
  );
}

/**
 * MatchDetailSkeleton – Skeleton màn hình chi tiết trận: header (mode, map,
 * meta), hàng tabs, khối chart + 7 hàng scoreboard. Tham gia shimmer chung.
 *
 * @returns View skeleton full màn hình chi tiết.
 */
export function MatchDetailSkeleton() {
  const themedStyles = useThemeValue(styles);
  useSharedShimmerLoop();

  return (
    <View style={themedStyles.detailSkeleton} accessibilityLabel="Loading match details">
      <View style={themedStyles.detailHeaderSkeleton}>
        <SkeletonBlock style={themedStyles.detailModeSkeleton} />
        <SkeletonBlock style={themedStyles.detailMapSkeleton} />
        <SkeletonBlock style={themedStyles.detailMetaSkeleton} />
      </View>
      <View style={themedStyles.detailTabsSkeleton}>
        <SkeletonBlock style={themedStyles.detailTabSkeleton} />
        <SkeletonBlock style={themedStyles.detailTabSkeleton} />
      </View>
      <View style={themedStyles.detailBodySkeleton}>
        <SkeletonBlock style={themedStyles.detailChartSkeleton} />
        {Array.from({ length: 7 }, (_, index) => (
          <SkeletonBlock key={index} style={themedStyles.detailRowSkeleton} />
        ))}
      </View>
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  statePanel: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: MATCH_SPACING.xxl,
    paddingVertical: MATCH_SPACING.xxxl,
  },
  stateTitle: {
    marginTop: MATCH_SPACING.md,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  stateBody: {
    maxWidth: 320,
    marginTop: MATCH_SPACING.sm,
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  stateActions: {
    flexDirection: "row",
    gap: MATCH_SPACING.sm,
    marginTop: MATCH_SPACING.xl,
  },
  primaryButton: {
    minHeight: MATCH_LAYOUT.minTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.lg,
    borderRadius: MATCH_RADIUS.medium,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).tabIndicator,
  },
  secondaryButton: {
    minHeight: MATCH_LAYOUT.minTouchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.lg,
    borderRadius: MATCH_RADIUS.medium,
    borderWidth: 1,
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surfaceElevated,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  primaryButtonText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 14,
    fontWeight: "800",
  },
  secondaryButtonText: {
    color: resolveThemeValue(MATCH_COLORS, theme.mode).textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  skeletonList: {
    gap: MATCH_SPACING.md,
  },
  skeletonBlock: {
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).skeleton,
    opacity: 0.82,
  },
  skeletonDay: {
    width: "100%",
    height: 112,
    borderRadius: MATCH_RADIUS.card,
  },
  skeletonCard: {
    minHeight: 158,
    padding: MATCH_SPACING.md,
    borderRadius: MATCH_RADIUS.card,
    borderWidth: 1,
    borderColor: resolveThemeValue(MATCH_COLORS, theme.mode).divider,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  skeletonTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: MATCH_SPACING.md,
  },
  skeletonAvatar: {
    width: 50,
    height: 50,
    borderRadius: MATCH_RADIUS.medium,
  },
  skeletonMain: {
    flex: 1,
    gap: MATCH_SPACING.sm,
  },
  skeletonShortLine: {
    width: "44%",
    height: 8,
    borderRadius: 4,
  },
  skeletonScore: {
    width: "60%",
    height: 22,
    borderRadius: 4,
  },
  skeletonLongLine: {
    width: "78%",
    height: 10,
    borderRadius: 4,
  },
  skeletonBadge: {
    width: 46,
    height: 32,
    borderRadius: MATCH_RADIUS.medium,
  },
  skeletonMetrics: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: MATCH_SPACING.xl,
  },
  skeletonMetric: {
    width: "15%",
    height: 24,
    borderRadius: 4,
  },
  detailSkeleton: {
    flex: 1,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).appBackground,
  },
  detailHeaderSkeleton: {
    height: 150,
    justifyContent: "center",
    gap: MATCH_SPACING.sm,
    paddingHorizontal: MATCH_SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
    backgroundColor: resolveThemeValue(MATCH_COLORS, theme.mode).surface,
  },
  detailModeSkeleton: {
    width: 92,
    height: 9,
    borderRadius: 4,
  },
  detailMapSkeleton: {
    width: 150,
    height: 30,
    borderRadius: 4,
  },
  detailMetaSkeleton: {
    width: 210,
    height: 11,
    borderRadius: 4,
  },
  detailTabsSkeleton: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    borderBottomColor: resolveThemeValue(MATCH_COLORS, theme.mode).border,
  },
  detailTabSkeleton: {
    width: "34%",
    height: 10,
    borderRadius: 4,
  },
  detailBodySkeleton: {
    gap: MATCH_SPACING.sm,
    padding: MATCH_SPACING.lg,
  },
  detailChartSkeleton: {
    width: "100%",
    height: 210,
    borderRadius: MATCH_RADIUS.card,
  },
  detailRowSkeleton: {
    width: "100%",
    height: MATCH_LAYOUT.scoreboardRowHeight,
    borderRadius: MATCH_RADIUS.medium,
  },
})));
