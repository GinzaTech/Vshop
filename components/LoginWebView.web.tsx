import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import { useState } from "react";
import { useTranslation } from "~/hooks/useAppTranslation";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import type { LoginWebViewProps } from "./LoginWebView.types";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";
import { LAYOUT, RADIUS, SPACING, TYPOGRAPHY } from "~/constants/DesignSystem";
import { useRiotInteractiveLogin } from "~/hooks/useRiotInteractiveLogin";
import {
  useRiotWebAuthBroker,
  type RiotWebAuthState,
} from "~/hooks/useRiotWebAuthBroker";
import MobileAccountMirrorPanel from "~/components/MobileAccountMirrorPanel";

export type { LoginWebViewProps } from "./LoginWebView.types";

const statusKey = (state: RiotWebAuthState) => {
  switch (state.kind) {
    case "checking": return "login_web_view.desktop_checking";
    case "ready": return state.mutationMode
      ? "login_web_view.desktop_ready_mutation"
      : "login_web_view.desktop_ready_read_only";
    case "opening": return "login_web_view.desktop_opening";
    case "waiting": return "login_web_view.desktop_waiting";
    case "completing": return "login_web_view.desktop_completing";
    case "cancelled": return "login_web_view.desktop_cancelled";
    case "error": return state.code === "AUTH_TIMEOUT"
      ? "login_web_view.desktop_timeout"
      : "login_web_view.desktop_unavailable";
  }
};

export default function LoginWebView({
  minHeight,
  style,
  expectedAccountId,
}: LoginWebViewProps) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const { height } = useAppWindowDimensions();
  const [manualOpened, setManualOpened] = useState(false);
  const [manualCallback, setManualCallback] = useState("");
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualIssue, setManualIssue] = useState<string | null>(null);
  const interactive = useRiotInteractiveLogin({ expectedAccountId });
  const broker = useRiotWebAuthBroker({
    loginUrl: interactive.loginUrl,
    onCallback: interactive.completeCallback,
  });
  const resolvedMinHeight = minHeight ?? Math.max(420, Math.min(height * 0.68, 620));
  const busy = ["checking", "opening", "waiting", "completing"]
    .includes(broker.state.kind);
  const canStart = interactive.authReady && Boolean(interactive.loginUrl) &&
    broker.state.kind === "ready";
  const canCancel = broker.state.kind === "opening" || broker.state.kind === "waiting";
  const canRetry = broker.state.kind === "error" || broker.state.kind === "cancelled";
  const issue = interactive.completionIssue;
  const status = interactive.loading || (
    manualOpened && broker.state.kind === "ready"
      ? t("login_web_view.desktop_manual_waiting")
      : t(statusKey(broker.state))
  );
  const canSubmitCallback = manualCallback.trim().length > 0 && !manualSubmitting;

  const openNormalBrowser = () => {
    if (!interactive.loginUrl) return;
    const opened = window.open(
      interactive.loginUrl,
      "_blank",
      "noopener,noreferrer",
    );
    if (!opened) {
      setManualIssue("login_web_view.desktop_popup_blocked");
      return;
    }
    setManualIssue(null);
    setManualOpened(true);
  };

  const submitManualCallback = async () => {
    const callbackUrl = manualCallback.trim();
    if (!callbackUrl || manualSubmitting) return;
    setManualSubmitting(true);
    setManualCallback("");
    try {
      await interactive.completeCallback(callbackUrl);
    } finally {
      setManualSubmitting(false);
    }
  };

  return (
    <View style={[themedStyles.container, { minHeight: resolvedMinHeight }, style]}>
      <View style={themedStyles.copyBlock}>
        <Text style={themedStyles.eyebrow}>{t("login_web_view.desktop_eyebrow")}</Text>
        <Text style={themedStyles.title}>{t("login_web_view.desktop_title")}</Text>
        <Text style={themedStyles.description}>
          {t("login_web_view.desktop_description")}
        </Text>
      </View>

      <MobileAccountMirrorPanel mode="import" />

      <View style={themedStyles.actions}>
        <Pressable
          testID="riot-web-login-open"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canStart, busy }}
          disabled={!canStart}
          onPress={openNormalBrowser}
          style={({ pressed }) => [
            themedStyles.primaryButton,
            !canStart && themedStyles.buttonDisabled,
            pressed && canStart && themedStyles.buttonPressed,
          ]}
        >
          <Text style={themedStyles.primaryButtonText}>
            {t("login_web_view.desktop_open")}
          </Text>
        </Pressable>

        {canStart ? (
          <Pressable
            testID="riot-web-login-automatic"
            accessibilityRole="button"
            onPress={() => { void broker.start(); }}
            style={themedStyles.secondaryButton}
          >
            <Text style={themedStyles.secondaryButtonText}>
              {t("login_web_view.desktop_automatic")}
            </Text>
          </Pressable>
        ) : null}

        {canCancel ? (
          <Pressable
            testID="riot-web-login-cancel"
            accessibilityRole="button"
            onPress={() => { void broker.cancel(); }}
            style={themedStyles.secondaryButton}
          >
            <Text style={themedStyles.secondaryButtonText}>
              {t("login_web_view.desktop_cancel")}
            </Text>
          </Pressable>
        ) : null}

        {canRetry ? (
          <Pressable
            testID="riot-web-login-retry"
            accessibilityRole="button"
            onPress={() => { void broker.retry(); }}
            style={themedStyles.secondaryButton}
          >
            <Text style={themedStyles.secondaryButtonText}>
              {t("login_web_view.desktop_retry")}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {manualOpened ? (
        <View style={themedStyles.manualPanel}>
          <Text style={themedStyles.manualInstructions}>
            {t("login_web_view.desktop_manual_instructions")}
          </Text>
          <TextInput
            testID="riot-web-callback-input"
            accessibilityLabel={t("login_web_view.desktop_callback_label")}
            value={manualCallback}
            onChangeText={setManualCallback}
            placeholder={t("login_web_view.desktop_callback_placeholder")}
            placeholderTextColor={designTheme.COLORS.TEXT_TERTIARY}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            maxLength={32_768}
            style={themedStyles.callbackInput}
          />
          <Pressable
            testID="riot-web-callback-submit"
            accessibilityRole="button"
            accessibilityState={{
              disabled: !canSubmitCallback,
              busy: manualSubmitting,
            }}
            disabled={!canSubmitCallback}
            onPress={() => { void submitManualCallback(); }}
            style={[
              themedStyles.primaryButton,
              !canSubmitCallback && themedStyles.buttonDisabled,
            ]}
          >
            <Text style={themedStyles.primaryButtonText}>
              {t("login_web_view.desktop_submit_callback")}
            </Text>
          </Pressable>
          <Text style={themedStyles.callbackNotice}>
            {t("login_web_view.desktop_callback_notice")}
          </Text>
        </View>
      ) : null}

      <View style={themedStyles.statusPanel}>
        <Text
          testID="riot-web-login-status"
          accessibilityLiveRegion="polite"
          style={themedStyles.statusText}
        >
          {status}
        </Text>
        {issue || manualIssue || broker.state.kind === "error" ? (
          <Text accessibilityRole="alert" style={themedStyles.issueText}>
            {issue
              ? t(issue)
              : manualIssue
                ? t(manualIssue)
                : t(statusKey(broker.state))}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  container: {
    flex: 1,
    alignSelf: "stretch",
    justifyContent: "space-between",
    gap: SPACING.lg,
    padding: SPACING.xl,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    backgroundColor: theme.COLORS.SURFACE,
  },
  copyBlock: {
    gap: SPACING.sm,
  },
  eyebrow: {
    color: theme.COLORS.TEXT_TERTIARY,
    fontSize: TYPOGRAPHY.caption,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: TYPOGRAPHY.title,
    fontWeight: "700",
  },
  description: {
    maxWidth: 620,
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: TYPOGRAPHY.body,
    lineHeight: 24,
  },
  actions: {
    alignItems: "flex-start",
    gap: SPACING.sm,
  },
  manualPanel: {
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER_STRONG,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  manualInstructions: {
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: TYPOGRAPHY.bodySmall,
    lineHeight: 20,
  },
  callbackInput: {
    minHeight: LAYOUT.minTouchTarget,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER_STRONG,
    borderRadius: RADIUS.button,
    color: theme.COLORS.TEXT_PRIMARY,
    backgroundColor: theme.COLORS.SURFACE,
  },
  callbackNotice: {
    color: theme.COLORS.TEXT_TERTIARY,
    fontSize: TYPOGRAPHY.caption,
    lineHeight: 18,
  },
  primaryButton: {
    minWidth: 220,
    minHeight: LAYOUT.minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.button,
    backgroundColor: theme.COLORS.PURE_BLACK,
  },
  primaryButtonText: {
    color: theme.COLORS.PURE_WHITE,
    fontSize: TYPOGRAPHY.bodySmall,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: LAYOUT.minTouchTarget,
    justifyContent: "center",
    paddingHorizontal: SPACING.sm,
  },
  secondaryButtonText: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: TYPOGRAPHY.bodySmall,
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  statusPanel: {
    gap: SPACING.xs,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  statusText: {
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: TYPOGRAPHY.bodySmall,
  },
  issueText: {
    color: theme.COLORS.WARNING,
    fontSize: TYPOGRAPHY.bodySmall,
    fontWeight: "600",
  },
})));
