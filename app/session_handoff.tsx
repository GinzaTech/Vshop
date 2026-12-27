import { SignalPress } from "~/components/ui/SignalPress";
import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "~/hooks/useAppTranslation";

import { useAccountStore } from "~/hooks/useAccountStore";
import { captureMobileAccountVaultEnvelope } from "~/services/mobile-handoff/snapshot";
import {
  claimMobileAccountVault,
  isMobileHandoffBuildEnabled,
  validateMobileHandoffParams,
} from "~/services/mobile-handoff/policy";
import { RADIUS, SPACING, TYPOGRAPHY } from "~/constants/DesignSystem";

type SendState = "idle" | "sending" | "sent" | "error";

export default function SessionHandoffScreen() {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const rawParams = useLocalSearchParams<{ id?: string | string[]; code?: string | string[] }>();
  const accounts = useAccountStore((state) => state.accounts);
  const activeAccountId = useAccountStore((state) => state.activeAccountId);
  const [sendState, setSendState] = useState<SendState>("idle");
  const sendInFlightRef = useRef(false);
  const enabled = isMobileHandoffBuildEnabled({
    platform: Platform.OS,
    publicFlag: process.env.EXPO_PUBLIC_VSHOP_DESKTOP_HANDOFF,
  });
  let params: Readonly<{ id: string; code: string }> | null = null;
  try {
    params = validateMobileHandoffParams(rawParams);
  } catch {
    params = null;
  }
  const active = accounts.find((account) => account.id === activeAccountId);
  const canSend = enabled && Boolean(params) && accounts.length > 0 &&
    (sendState === "idle" || sendState === "error");

  const send = async () => {
    if (!canSend || !params || sendInFlightRef.current) return;
    sendInFlightRef.current = true;
    setSendState("sending");
    try {
      const envelope = captureMobileAccountVaultEnvelope();
      await claimMobileAccountVault({ ...params, envelope });
      setSendState("sent");
    } catch {
      setSendState("error");
    } finally {
      sendInFlightRef.current = false;
    }
  };

  if (!enabled || !params) {
    return (
      <SafeAreaView style={themedStyles.screen}>
        <Text accessibilityRole="alert" style={themedStyles.issue}>
          {t("mobile_handoff.unavailable")}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={themedStyles.screen}>
      <View style={themedStyles.card}>
        <Text style={themedStyles.eyebrow}>{t("mobile_handoff.eyebrow")}</Text>
        <Text style={themedStyles.title}>{t("mobile_handoff.title")}</Text>
        <Text style={themedStyles.description}>{t("mobile_handoff.description")}</Text>
        <View style={themedStyles.summary}>
          <Text style={themedStyles.summaryLabel}>{t("mobile_handoff.account_count")}</Text>
          <Text style={themedStyles.summaryValue}>{accounts.length}</Text>
          <Text style={themedStyles.summaryLabel}>{t("mobile_handoff.active_account")}</Text>
          <Text style={themedStyles.summaryValue}>
            {active ? `${active.name}#${active.tagLine}` : t("mobile_handoff.unknown_account")}
          </Text>
          <Text style={themedStyles.summaryLabel}>{t("mobile_handoff.destination")}</Text>
          <Text style={themedStyles.summaryValue}>Desktop localhost</Text>
        </View>
        <Text style={themedStyles.warning}>{t("mobile_handoff.warning")}</Text>
        <SignalPress
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSend, busy: sendState === "sending" }}
          disabled={!canSend}
          onPress={() => { void send(); }}
          style={[themedStyles.button, !canSend && themedStyles.buttonDisabled]}
          testID="mobile-handoff-send"
        >
          <Text style={themedStyles.buttonText}>
            {sendState === "sending"
              ? t("mobile_handoff.sending")
              : t("mobile_handoff.send")}
          </Text>
        </SignalPress>
        {sendState === "sent" ? (
          <Text accessibilityLiveRegion="polite" style={themedStyles.success}>
            {t("mobile_handoff.sent")}
          </Text>
        ) : null}
        {sendState === "error" ? (
          <Text accessibilityRole="alert" style={themedStyles.issue}>
            {t("mobile_handoff.error")}
          </Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  screen: {
    alignItems: "center",
    backgroundColor: theme.COLORS.BACKGROUND,
    flex: 1,
    justifyContent: "center",
    padding: SPACING.md,
  },
  card: {
    backgroundColor: theme.COLORS.SURFACE,
    borderColor: theme.COLORS.BORDER,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    gap: SPACING.md,
    maxWidth: 520,
    padding: SPACING.xl,
    width: "100%",
  },
  eyebrow: { color: theme.COLORS.TEXT_SECONDARY, fontSize: TYPOGRAPHY.caption, fontWeight: "800" },
  title: { color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.title, fontWeight: "900" },
  description: { color: theme.COLORS.TEXT_SECONDARY, fontSize: TYPOGRAPHY.body, lineHeight: 24 },
  summary: { backgroundColor: theme.COLORS.SURFACE_MUTED, borderRadius: RADIUS.md, gap: SPACING.xs, padding: SPACING.md },
  summaryLabel: { color: theme.COLORS.TEXT_SECONDARY, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "700" },
  summaryValue: { color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.body, fontWeight: "800" },
  warning: { color: theme.COLORS.WARNING, fontSize: TYPOGRAPHY.bodySmall, lineHeight: 20 },
  button: { alignItems: "center", backgroundColor: theme.COLORS.PURE_BLACK, borderRadius: RADIUS.button, minHeight: 48, justifyContent: "center", paddingHorizontal: SPACING.md },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: theme.COLORS.PURE_WHITE, fontSize: TYPOGRAPHY.body, fontWeight: "800" },
  success: { color: theme.COLORS.SUCCESS, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "700" },
  issue: { color: theme.COLORS.WARNING, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "700" },
})));
