import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
/**
 * ErrorBoundary — Bắt lỗi render trong React component tree.
 * Hiển thị fallback UI thay vì crash toàn app.
 * Cho phép user "Thử lại" (reset state) hoặc "Về Trang chủ".
 */
import React from "react";
import * as Sentry from "@sentry/react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTranslation } from "~/hooks/useAppTranslation";

import { RADIUS } from "~/constants/DesignSystem";
import RecoveryUpdateActions from "~/components/ui/RecoveryUpdateActions";
import { markRecoveryStartupFailure } from "~/utils/recovery-update";

type ErrorBoundaryProps = {
  children: React.ReactNode;
};

type ErrorBoundaryState = {
  error: Error | null;
};

/**
 * ErrorBoundaryImpl – Class component bắt lỗi render của cây con.
 * Khi có lỗi: hiển thị ErrorFallback thay vì children; khi sạch: render lại
 * children như bình thường. State.error lưu Error đang được bắt (null = sạch).
 */
class ErrorBoundaryImpl extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  // state khởi tạo: chưa có lỗi nào được bắt
  state: ErrorBoundaryState = { error: null };

  /**
   * getDerivedStateFromError – Lifecycle do React gọi khi cây con throw.
   * @param error – Error được ném ra từ cây con.
   * @returns State mới chứa error để render fallback UI.
   */
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  /**
   * componentDidCatch – Side effect khi bắt được lỗi render.
   * Gửi error + componentStack lên Sentry (để debug production) và log console
   * trong __DEV__. Không thay đổi state (đã xử lý ở getDerivedStateFromError).
   * @param error – Error được ném ra.
   * @param errorInfo – Thông tin React kèm componentStack của lỗi.
   */
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack ?? "unavailable",
        },
      },
    });
    void markRecoveryStartupFailure();
    if (__DEV__) {
      console.error("[ErrorBoundary]", error, errorInfo.componentStack);
    }
  }

  /**
   * handleReset – Xoá lỗi đang giữ trong state để thử render lại children.
   * Được gọi từ nút "Thử lại" và "Về Trang chủ" của ErrorFallback.
   */
  handleReset = () => this.setState({ error: null });

  /**
   * render – Render children khi bình thường, ErrorFallback khi có lỗi.
   * @returns Cây con hoặc fallback UI tuỳ state.error.
   */
  render() {
    if (this.state.error) {
      return <ErrorFallback error={this.state.error} onReset={this.handleReset} />;
    }
    return this.props.children;
  }
}

/**
 * ErrorFallback — UI hiển thị khi có lỗi render
 * Màn hình full-screen (SafeAreaView + ScrollView) với icon cảnh báo, tiêu đề,
 * message từ i18n, chi tiết error (chỉ __DEV__) và 2 nút hành động:
 * "Thử lại" (reset state) và "Về Trang chủ" (reset + router.replace).
 *
 * @param error – Error đã được bắt, hiển thị stack trong dev.
 * @param onReset – Callback xoá state.error của ErrorBoundaryImpl.
 * @returns SafeAreaView chứa fallback UI.
 */
function ErrorFallback({ error, onReset }: { error: Error; onReset: () => void }) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SafeAreaView style={themedStyles.screen}>
      <ScrollView contentContainerStyle={themedStyles.content}>
        <Text style={themedStyles.icon}>⚠️</Text>
        <Text style={themedStyles.title}>
          {t("error_boundary.title", { defaultValue: "Đã xảy ra lỗi" })}
        </Text>
        <Text style={themedStyles.message}>
          {t("error_boundary.message", {
            defaultValue: "Ứng dụng gặp sự cố không mong muốn. Vui lòng thử lại.",
          })}
        </Text>
        {__DEV__ ? (
          <Text style={themedStyles.devError} selectable>
            {error.message}
            {"\n\n"}
            {error.stack}
          </Text>
        ) : null}
        <View style={themedStyles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onReset}
            style={({ pressed }) => [themedStyles.primaryButton, pressed && themedStyles.buttonPressed]}
          >
            <Text style={themedStyles.primaryText}>
              {t("error_boundary.retry", { defaultValue: "Thử lại" })}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onReset();
              router.replace("/profile");
            }}
            style={({ pressed }) => [themedStyles.secondaryButton, pressed && themedStyles.buttonPressed]}
          >
            <Text style={themedStyles.secondaryText}>
              {t("error_boundary.home", { defaultValue: "Về Trang chủ" })}
            </Text>
          </Pressable>
        </View>
        <View style={themedStyles.updateRecovery}>
          <RecoveryUpdateActions />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  icon: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: theme.COLORS.TEXT_PRIMARY,
    textAlign: "center",
  },
  message: {
    marginTop: 8,
    fontSize: 15,
    color: theme.COLORS.TEXT_SECONDARY,
    textAlign: "center",
    lineHeight: 22,
  },
  devError: {
    marginTop: 20,
    fontSize: 11,
    fontFamily: "monospace",
    color: theme.COLORS.TEXT_SECONDARY,
    backgroundColor: theme.COLORS.SURFACE,
    padding: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 32,
  },
  primaryButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    backgroundColor: theme.COLORS.VALORANT_RED,
  },
  secondaryButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.button,
    backgroundColor: theme.COLORS.SURFACE,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  primaryText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryText: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 15,
    fontWeight: "600",
  },
  updateRecovery: {
    width: "100%",
    maxWidth: 520,
    marginTop: 16,
  },
})));

/**
 * ErrorBoundary – Export component dưới dạng arrow alias của ErrorBoundaryImpl
 * (giữ cùng tham chiếu class để dùng trong app root).
 */
export const ErrorBoundary = ErrorBoundaryImpl;
