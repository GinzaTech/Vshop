import { SignalPress } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";

import AppIcon from "~/components/ui/AppIcon";
import { RADIUS, SPACING } from "~/constants/DesignSystem";
import { useRecoveryUpdate } from "~/hooks/useRecoveryUpdate";
import type { RecoveryUpdateState } from "~/utils/recovery-update";

function statusCopy(
  state: RecoveryUpdateState,
  t: (key: string, options?: { defaultValue?: string }) => string,
) {
  switch (state.kind) {
    case "checking":
      return t("recovery_update.checking", { defaultValue: "Checking for an update…" });
    case "downloading":
      return t("recovery_update.downloading", { defaultValue: "Downloading the update…" });
    case "restarting":
      return t("recovery_update.restarting", { defaultValue: "Restarting VShop…" });
    case "up-to-date":
      return t("recovery_update.up_to_date", { defaultValue: "VShop is already up to date." });
    case "native-update":
      return t("recovery_update.native_required", {
        defaultValue: "A newer native build is required.",
      });
    case "error":
      return state.message;
    case "idle":
    default:
      return " ";
  }
}

export default function RecoveryUpdateActions() {
  const { checkAndApply, state } = useRecoveryUpdate();
  return <RecoveryUpdateActionsView state={state} checkAndApply={checkAndApply} />;
}

/** Shared presentation permits DEV QA to supply local, non-network callbacks. */
export function RecoveryUpdateActionsView({ state, checkAndApply }: {
  state: RecoveryUpdateState; checkAndApply: () => void;
}) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const busy =
    state.kind === "checking" ||
    state.kind === "downloading" ||
    state.kind === "restarting";

  return (
    <View style={themedStyles.container}>
      <Text
        accessibilityLiveRegion={state.kind === "error" ? "assertive" : "polite"}
        testID="recovery-update-status"
        style={[themedStyles.status, state.kind === "error" && themedStyles.errorStatus]}
      >
        {statusCopy(state, t)}
      </Text>
      <View style={themedStyles.actions}>
        <SignalPress
          accessibilityRole="button"
          accessibilityLabel={t("recovery_update.check", {
            defaultValue: "Check for app update",
          })}
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          onPress={checkAndApply}
          testID="recovery-check-update-button"
          style={({ pressed }) => [
            themedStyles.primaryButton,
            pressed && !busy && themedStyles.pressed,
            busy && themedStyles.disabled,
          ]}
        >
          <AppIcon
            name={busy ? "updateChecking" : "update"}
            size={18}
            color={designTheme.COLORS.PURE_WHITE}
            decorative
          />
          <Text style={themedStyles.primaryText}>
            {t("recovery_update.check", {
              defaultValue: "Check for app update",
            })}
          </Text>
        </SignalPress>
        {state.kind === "native-update" ? (
          <SignalPress
            accessibilityRole="link"
            accessibilityLabel={t("recovery_update.open_release", {
              defaultValue: "Open latest release",
            })}
            onPress={() => Linking.openURL(state.releaseUrl)}
            testID="recovery-open-release-button"
            style={({ pressed }) => [
              themedStyles.secondaryButton,
              pressed && themedStyles.pressed,
            ]}
          >
            <Text style={themedStyles.secondaryText}>
              {t("recovery_update.open_release", {
                defaultValue: "Open latest release",
              })}
            </Text>
          </SignalPress>
        ) : null}
      </View>
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  container: {
    minHeight: 86,
    marginTop: SPACING.sm,
  },
  status: {
    minHeight: 20,
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 12,
    lineHeight: 18,
  },
  errorStatus: {
    color: theme.COLORS.WARNING,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  primaryButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.PURE_BLACK,
  },
  secondaryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: theme.COLORS.BORDER,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  primaryText: {
    color: theme.COLORS.PURE_WHITE,
    fontSize: 13,
    fontWeight: "800",
  },
  secondaryText: {
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 13,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.55,
  },
})));
