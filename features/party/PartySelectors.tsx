import { SignalPress } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import React, { useEffect, useRef, useState } from "react";
import { FlatList, Modal, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";
import GlassCard from "~/components/ui/GlassCard";
import AppIcon from "~/components/ui/AppIcon";

import { useMotionPreference } from "~/hooks/useMotionPreference";
import type { PartyActions, PartyViewModel } from "./party-types";
import { partyStyles as s } from "./party.styles";

/** Synchronous lock closes the gap before the controller's busy prop renders. */
export function usePartyActionGuard(externalBusy: boolean, failureLabel: string) {
  const running = useRef(false);
  const mounted = useRef(true);
  const busyRef = useRef(externalBusy);
  busyRef.current = externalBusy;
  const [pending, setPending] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  async function run(name: string, callback: () => void | Promise<unknown>) {
    if (running.current || busyRef.current) return false;
    running.current = true;
    setPending(name);
    setLocalError(null);
    try {
      const result = await callback();
      if (result === false) {
        if (mounted.current) setLocalError(failureLabel);
        return false;
      }
      return true;
    } catch {
      if (mounted.current) setLocalError(failureLabel);
      return false;
    } finally {
      running.current = false;
      if (mounted.current) setPending(null);
    }
  }
  return { pending, localError, run };
}

type Props = {
  model: PartyViewModel;
  disabled: boolean;
  errorMessage: string | null;
  onQueueChange: PartyActions["onQueueChange"];
  onPrivacyChange: PartyActions["onPrivacyChange"];
};

export default function PartySelectors({ model, disabled, errorMessage, onQueueChange, onPrivacyChange }: Props) {
  const designTheme = useDesignSystem();
  const themedS = useThemeValue(s);
  const { t } = useTranslation();
  const reduceMotion = useMotionPreference();
  const [selector, setSelector] = useState<"queue" | "privacy" | null>(null);
  const [completed, setCompleted] = useState(false);
  useEffect(() => {
    if (!completed) return;
    if (!errorMessage) setSelector(null);
    setCompleted(false);
  }, [completed, errorMessage]);
  const guard = usePartyActionGuard(disabled, t("party_page.action_failed", { defaultValue: "Action failed. Please try again." }));
  const blocked = disabled || guard.pending !== null || !model.canManage || !model.partyId;
  const queueLabel = model.queueLabel || t("party_page.queue_unavailable", { defaultValue: "Queue unavailable" });
  const privacyLabel = model.privacy === "OPEN"
    ? t("party_page.open", { defaultValue: "Open" })
    : model.privacy === "CLOSED" ? t("party_page.closed", { defaultValue: "Closed" })
      : t("party_page.privacy_unavailable", { defaultValue: "Privacy unavailable" });
  const options = selector === "queue" ? model.queueOptions : [
    { id: "OPEN", label: t("party_page.open", { defaultValue: "Open" }), enabled: true },
    { id: "CLOSED", label: t("party_page.closed", { defaultValue: "Closed" }), enabled: true },
  ];
  const choose = async (id: string, enabled: boolean) => {
    if (blocked || !enabled) return;
    const succeeded = await guard.run("selector", () => selector === "queue"
      ? onQueueChange(id) : onPrivacyChange(id === "OPEN" ? "OPEN" : "CLOSED"));
    if (succeeded) setCompleted(true);
  };
  return (
    <>
      <GlassCard variant="flat" style={themedS.card} contentStyle={themedS.flush}>
        <SignalPress accessibilityRole="button" accessibilityLabel={t("party_page.queue_control", { defaultValue: "Queue: {{queue}}", queue: queueLabel })}
          accessibilityState={{ disabled: blocked, expanded: selector === "queue" }} disabled={blocked}
          onPress={() => setSelector("queue")} style={[themedS.settingsRow, blocked && themedS.disabled]}>
          <AppIcon name="combatSword" size={24} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
          <Text style={themedS.settingsLabel}>{t("party_page.queue", { defaultValue: "Queue" })}</Text>
          <Text style={themedS.settingsValue} numberOfLines={1}>{queueLabel}</Text>
          <AppIcon name="chevronDown" size={24} color={designTheme.COLORS.WARNING} decorative />
        </SignalPress>
        <View style={themedS.divider} />
        <SignalPress accessibilityRole="button" accessibilityLabel={t("party_page.privacy_control", { defaultValue: "Privacy: {{privacy}}", privacy: privacyLabel })}
          accessibilityState={{ disabled: blocked, expanded: selector === "privacy" }} disabled={blocked}
          onPress={() => setSelector("privacy")} style={[themedS.settingsRow, blocked && themedS.disabled]}>
          <AppIcon name="lockAgent" size={24} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
          <Text style={themedS.settingsLabel}>{t("party_page.privacy", { defaultValue: "Privacy" })}</Text>
          <Text style={themedS.settingsValue} numberOfLines={1}>{privacyLabel}</Text>
          <AppIcon name="chevronDown" size={24} color={designTheme.COLORS.WARNING} decorative />
        </SignalPress>
      </GlassCard>
      {selector && <Modal transparent visible animationType={reduceMotion ? "none" : "fade"} onRequestClose={() => setSelector(null)}>
        <View style={themedS.backdrop}>
          <View style={themedS.dialog} accessibilityViewIsModal aria-modal>
            <View style={themedS.spread}>
              <Text style={[themedS.title, themedS.flexible]} accessibilityRole="header">{selector === "queue"
                ? t("party_page.choose_queue", { defaultValue: "Choose queue" })
                : t("party_page.choose_privacy", { defaultValue: "Choose privacy" })}</Text>
              <SignalPress accessibilityRole="button" accessibilityLabel={t("party_page.close_selector", { defaultValue: "Close selector" })}
                onPress={() => setSelector(null)} style={themedS.iconButton}>
                <AppIcon name="close" size={24} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
              </SignalPress>
            </View>
            {(errorMessage || guard.localError) && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={themedS.error}>{errorMessage || guard.localError}</Text>}
            <FlatList data={options} keyExtractor={item => item.id} renderItem={({ item }) => {
              const selected = item.id === (selector === "queue" ? model.queueId : model.privacy);
              const optionDisabled = blocked || !item.enabled;
              return <SignalPress accessibilityRole="button" accessibilityLabel={item.label}
                accessibilityState={{ disabled: optionDisabled, selected, busy: guard.pending !== null }} disabled={optionDisabled}
                onPress={() => { void choose(item.id, item.enabled); }} style={[themedS.option, selected && themedS.selected, optionDisabled && themedS.disabled]}>
                <Text style={[themedS.secondary, themedS.flexible]} numberOfLines={2}>{item.label}</Text>
                {selected && <AppIcon name="check" size={20} color={designTheme.COLORS.WARNING} decorative />}
              </SignalPress>;
            }} />
          </View>
        </View>
      </Modal>}
    </>
  );
}
