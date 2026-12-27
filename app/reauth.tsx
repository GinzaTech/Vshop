import { SignalTouch } from "~/components/ui/SignalPress";
import { PhoneSignIn } from "~/components/PhoneSetup";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📄 app/reauth.tsx — Màn hình đăng nhập lại (re-authentication)
// Được điều hướng đến khi token của người dùng đã hết hạn
// hoặc không thể khôi phục session từ cache.

import { useTranslation } from "~/hooks/useAppTranslation";
import { useCallback, useEffect } from "react";
import {
  BackHandler,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Paragraph, Title } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import LoginWebView from "~/components/LoginWebView";

import AppIcon from "~/components/ui/AppIcon";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import GlassCard from "~/components/ui/GlassCard";
import { restoreCurrentAccountAuthCookies } from "~/services/accounts/session";

/**
 * ReAuth — Component yêu cầu người dùng đăng nhập lại.
 *
 * Các giá trị:
 * - windowHeight: Chiều cao cửa sổ hiện tại.
 * - insets: Khoảng cách safe area (notch, status bar, home indicator).
 * - loginHeight: Chiều cao tối thiểu cho LoginWebView,
 *   đảm bảo >= 520px và co giãn theo windowHeight.
 *
 * Layout:
 * - Header: "Tài khoản Riot" + "Chào mừng trở lại" + mô tả.
 * - GlassCard chứa LoginWebView để xử lý OAuth.
 *
 * @returns {JSX.Element} Màn hình re-auth.
 */
function ReAuth() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; accountId?: string }>();
  const { height: windowHeight } = useAppWindowDimensions();
  const insets = useSafeAreaInsets();
  const mode = params.mode === "add" || params.mode === "switch"
    ? params.mode
    : "reauth";
  const canCancel = mode !== "reauth";
  /**
   * cancelReauthentication — Hủy flow đăng nhập và quay về trang Settings.
   * Chỉ dùng được ở mode "add"/"switch" (canCancel). Khôi phục cookies của
   * account hiện tại trước khi điều hướng để không làm hỏng phiên đang chạy.
   * Side effects: network (restore cookies), navigation (router.replace).
   */
  const cancelReauthentication = useCallback(async () => {
    await restoreCurrentAccountAuthCookies();
    router.replace("/settings");
  }, [router]);

  // Effect: Chặn nút Back phần cứng khi ở mode có thể hủy (add/switch) —
  // thay vì thoát màn hình, gọi cancelReauthentication để khôi phục cookies.
  // Cleanup: gỡ subscription khi unmount hoặc khi canCancel/callback đổi.
  useEffect(() => {
    if (!canCancel) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        void cancelReauthentication();
        return true;
      }
    );
    return () => subscription.remove();
  }, [canCancel, cancelReauthentication]);
  const title =
    mode === "add"
      ? t("settings_page.accounts.add_title")
      : mode === "switch"
        ? t("settings_page.accounts.switch_title")
        : t("welcome_back");
  const subtitle =
    mode === "add"
      ? t("settings_page.accounts.add_subtitle")
      : mode === "switch"
        ? t("settings_page.accounts.switch_subtitle")
        : t("welcome_back_info");

  if (Platform.OS !== "web") {
    return <PhoneSignIn title={title} subtitle={subtitle}
      backLabel={t("settings_page.accounts.back_to_more")}
      onBack={canCancel ? () => void cancelReauthentication() : undefined}
      expectedAccountId={mode === "switch" ? params.accountId : undefined} />;
  }

  // Tính chiều cao login webview, đảm bảo >= 520
  const loginHeight = Math.max(
    520,
    windowHeight - insets.top - insets.bottom - 160
  );

  return (
    <ScrollView
      style={themedStyles.root}
      contentContainerStyle={[
        themedStyles.content,
        {
          paddingTop: Math.max(20, insets.top + 12),
          paddingBottom: Math.max(20, insets.bottom + 20),
        },
      ]}
      keyboardShouldPersistTaps="handled" // Cho phép tap vào TextInput trong webview
    >
      {/* ── Header ── */}
      <View style={themedStyles.header}>
        {canCancel ? (
          <SignalTouch
            activeOpacity={0.75}
            onPress={() => void cancelReauthentication()}
            style={themedStyles.backButton}
            accessibilityRole="button"
            accessibilityLabel={t("settings_page.accounts.back_to_more")}
          >
            <AppIcon
              name="back"
              size={20}
              color={designTheme.COLORS.TEXT_PRIMARY}
              decorative
            />
            <Paragraph style={themedStyles.backButtonText}>
              {t("settings_page.accounts.back_to_more")}
            </Paragraph>
          </SignalTouch>
        ) : null}
        <Paragraph style={{ color: designTheme.COLORS.TEXT_SECONDARY }}>
          {t("reauth.riot_account")}
        </Paragraph>
        <Title style={{ fontSize: 32, fontWeight: "700", color: designTheme.COLORS.TEXT_PRIMARY }}>
          {title}
        </Title>
        <Paragraph style={{ marginTop: 4, color: designTheme.COLORS.TEXT_SECONDARY }}>
          {subtitle}
        </Paragraph>
      </View>

      {/* ── Form đăng nhập ── */}
      <GlassCard variant="flat" style={themedStyles.loginCard} contentStyle={themedStyles.loginCardContent}>
        <LoginWebView
          minHeight={loginHeight}
          expectedAccountId={mode === "switch" ? params.accountId : undefined}
        />
      </GlassCard>
    </ScrollView>
  );
}

export default ReAuth;

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = createThemeValue((theme) => (StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 16,  // Khoảng cách giữa header và login card
  },
  backButton: {
    minHeight: 44,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  backButtonText: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontWeight: "700",
  },
  loginCard: {
    flexGrow: 1,       // Card co giãn theo nội dung
  },
  loginCardContent: {
    flex: 1,           // Nội dung bên trong chiếm toàn bộ card
  },
})));
