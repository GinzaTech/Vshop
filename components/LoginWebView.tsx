import { SignalPress } from "~/components/ui/SignalPress";
import { RADIUS } from "~/constants/DesignSystem";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import { useState } from "react";
import { useTranslation } from "~/hooks/useAppTranslation";
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  View,
} from "react-native";
import WebView from "react-native-webview";

import type { LoginWebViewProps } from "./LoginWebView.types";
import Loading from "./Loading";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";

import { useRiotInteractiveLogin } from "~/hooks/useRiotInteractiveLogin";
import {
  isAllowedRiotAuthNavigation,
  isRiotAuthCallbackUrl,
} from "~/utils/riot-auth-navigation";
import { sanitizeErrorForLog } from "~/utils/log-redaction";

export type { LoginWebViewProps } from "./LoginWebView.types";

/** Native Riot sign-in shell. Expo Web resolves LoginWebView.web.tsx instead. */
export default function LoginWebView({
  minHeight,
  style,
  expectedAccountId,
}: LoginWebViewProps) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const { height } = useAppWindowDimensions();
  const [pageLoading, setPageLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [webIssue, setWebIssue] = useState<string | null>(null);
  const {
    authReady,
    loginUrl,
    loading,
    completionIssue,
    completeCallback,
  } = useRiotInteractiveLogin({ expectedAccountId });
  const resolvedMinHeight = minHeight ?? Math.max(500, Math.min(height * 0.74, 720));

  if (!authReady || !loginUrl) {
    if (completionIssue) {
      return (
        <Text accessibilityRole="alert" style={themedStyles.issueText}>
          {t(completionIssue)}
        </Text>
      );
    }
    return <Loading msg={t("fetching.progress")} />;
  }

  const renderedIssue = webIssue ?? (completionIssue ? t(completionIssue) : null);

  return (
    <View
      style={[themedStyles.container, { minHeight: resolvedMinHeight }, style]}
      renderToHardwareTextureAndroid
    >
      <WebView
        key={attempt}
        style={themedStyles.webView}
        nestedScrollEnabled
        keyboardDisplayRequiresUserAction
        automaticallyAdjustContentInsets={false}
        userAgent="Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/92.0.4515.131 Mobile Safari/537.36"
        originWhitelist={[
          "https://*.riotgames.com",
          "https://riotgames.com",
          "https://*.playvalorant.com",
          "https://playvalorant.com",
        ]}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        setSupportMultipleWindows={false}
        cacheEnabled
        source={{ uri: loginUrl }}
        onShouldStartLoadWithRequest={(request) => {
          if (isAllowedRiotAuthNavigation(request.url)) return true;
          if (/^https?:\/\//i.test(request.url)) {
            void Linking.openURL(request.url).catch((error: unknown) => {
              if (__DEV__) {
                console.warn(
                  "[LoginWebView] Could not open external URL",
                  sanitizeErrorForLog(error),
                );
              }
            });
          }
          return false;
        }}
        onNavigationStateChange={(state) => {
          if (state.url && isRiotAuthCallbackUrl(state.url)) {
            void completeCallback(state.url);
          }
        }}
        onLoadStart={() => { setWebIssue(null); setPageLoading(true); }}
        onLoadEnd={() => setPageLoading(false)}
        onError={(event) => {
          if (isRiotAuthCallbackUrl(event.nativeEvent.url || "")) {
            setWebIssue(null);
            return;
          }
          setWebIssue(`${t("login_web_view.error")} (${event.nativeEvent.code})`);
          if (__DEV__) {
            console.log(
              "[LoginWebView] error",
              sanitizeErrorForLog(event.nativeEvent),
            );
          }
        }}
        onHttpError={(event) => {
          if (isRiotAuthCallbackUrl(event.nativeEvent.url || "")) {
            setWebIssue(null);
            return;
          }
          setWebIssue(t("login_web_view.http_error", {
            statusCode: event.nativeEvent.statusCode,
            description: "",
          }).trim());
          if (__DEV__) {
            console.log(
              "[LoginWebView] http-error",
              sanitizeErrorForLog({ status: event.nativeEvent.statusCode }),
            );
          }
        }}
        injectedJavaScriptBeforeContentLoaded={`(function() {
          let attempts = 0;
          const maxAttempts = 250;
          const deleteCookieBanner = () => {
            if (document.getElementsByClassName('osano-cm-window').length > 0) document.getElementsByClassName('osano-cm-window')[0].style = "display:none;";
            else if (attempts++ < maxAttempts) setTimeout(deleteCookieBanner, 20);
          };
          deleteCookieBanner();
        })();`}
      />
      {pageLoading && !renderedIssue && !loading ? (
        <View pointerEvents="none" style={themedStyles.progress}>
          <ActivityIndicator size="small" color={themedStyles.retryText.color} />
        </View>
      ) : null}
      {renderedIssue ? <View style={themedStyles.errorRow}>
        <Text accessibilityRole="alert" style={[themedStyles.issueText, { flex: 1 }]}>{renderedIssue}</Text>
        {webIssue && !loading ? <SignalPress testID="retry-login-page" accessibilityRole="button" style={themedStyles.retry}
          onPress={() => { setWebIssue(null); setAttempt(value => value + 1); }}>
          <Text style={themedStyles.retryText}>{t("friends_page.retry")}</Text>
        </SignalPress> : null}
      </View> : null}
      {loading ? (
        <View style={StyleSheet.absoluteFill} accessibilityLiveRegion="polite">
          <Loading msg={loading} />
        </View>
      ) : null}
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  container: {
    flex: 1,
    alignSelf: "stretch",
    borderRadius: RADIUS.card,
    overflow: "hidden",
    backgroundColor: theme.COLORS.SURFACE,
  },
  webView: {
    flex: 1,
    backgroundColor: theme.COLORS.SURFACE,
  },
  progress: { position: "absolute", right: 12, top: 12 },
  errorRow: { flexDirection: "row", alignItems: "center", backgroundColor: theme.COLORS.SURFACE },
  retry: { minHeight: 48, minWidth: 48, justifyContent: "center", paddingHorizontal: 12 },
  retryText: { color: theme.COLORS.SIGNAL_TEXT, fontWeight: "700" },
  issueText: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 12,
    borderTopWidth: 1,
    borderTopColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SURFACE,
  },
})));
