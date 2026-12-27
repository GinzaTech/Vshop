import { SignalPress } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import React from "react";
import { FlatList, Modal, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CachedImage } from "~/components/CachedImage";
import AppIcon from "~/components/ui/AppIcon";
import EmptyStateCard from "~/components/ui/EmptyStateCard";
import ValorantButton from "~/components/ui/ValorantButton";
import { RADIUS, SPACING } from "~/constants/DesignSystem";
import { LiquidGlassDecoration } from "~/components/ui/LiquidGlassSurface";
import { useMotionPreference } from "~/hooks/useMotionPreference";
import type { AgentSelectModalProps } from "./party-types";
import { usePartyActionGuard } from "./PartySelectors";
import { partyStyles as s } from "./party.styles";

export function AgentSelectModal({ visible, agents, selectedAgentId, unavailableAgentIds = [],
  locking, errorMessage, onSelect, onLock, onClose }: AgentSelectModalProps) {
  const designTheme = useDesignSystem();
  const themedS = useThemeValue(s);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useMotionPreference();
  const guard = usePartyActionGuard(locking,
    t("party_page.lock_failed", { defaultValue: "Unable to lock agent. Please try again." }));
  const busy = locking || guard.pending !== null;
  const selectedAvailable = agents.some(agent => agent.uuid === selectedAgentId)
    && !unavailableAgentIds.includes(selectedAgentId ?? "");
  const displayError = errorMessage || guard.localError;
  const close = () => { if (!busy) onClose(); };
  if (!visible) return null;
  return (
    <Modal visible transparent animationType={reduceMotion ? "none" : "fade"} onRequestClose={close}>
      <View style={[themedS.modalScreen, { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.md }]}>
        <View style={themedS.agentDialog} accessibilityViewIsModal aria-modal>
          <LiquidGlassDecoration radius={RADIUS.screen} density="dense" />
          <View style={themedS.spread}>
            <Text accessibilityRole="header" style={[themedS.sectionTitle, themedS.flexible]}>{t("party_page.select_agent", { defaultValue: "Select agent" })}</Text>
            <SignalPress accessibilityRole="button" accessibilityLabel={t("party_page.close_agents", { defaultValue: "Close agent selection" })}
              accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={close} style={[themedS.iconButton, busy && themedS.disabled]}>
              <AppIcon name="close" size={24} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
            </SignalPress>
          </View>
          <Text style={themedS.secondary}>{t("party_page.agent_instruction", { defaultValue: "Choose an agent, then lock to confirm." })}</Text>
          {!!displayError && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={themedS.error}>{displayError}</Text>}
          <FlatList data={agents} keyExtractor={agent => agent.uuid} numColumns={3} style={themedS.agentGrid}
            contentContainerStyle={themedS.agentContent} columnWrapperStyle={themedS.agentColumns}
            ListEmptyComponent={<EmptyStateCard variant="flat" style={themedS.card} title={t("party_page.agents_unavailable", { defaultValue: "Agents unavailable" })} />}
            renderItem={({ item }) => {
              const unavailable = unavailableAgentIds.includes(item.uuid);
              const disabled = busy || unavailable;
              const selected = item.uuid === selectedAgentId;
              return <SignalPress accessibilityRole="button" accessibilityLabel={item.displayName}
                accessibilityHint={unavailable ? t("party_page.agent_unavailable", { defaultValue: "Agent unavailable" })
                  : t("party_page.select_agent_hint", { defaultValue: "Selects this agent. Use Lock agent to confirm." })}
                accessibilityState={{ disabled, selected, busy }} disabled={disabled}
                onPress={() => { if (!disabled) onSelect(item.uuid); }} style={[themedS.agentTile, selected && themedS.selected, disabled && themedS.disabled]}>
                {item.displayIcon ? <CachedImage source={{ uri: item.displayIcon }} cacheId={`agent:${item.uuid}:icon`}
                  style={themedS.agentPortrait} contentFit="contain" accessible={false} />
                  : <View style={[themedS.agentPortrait, themedS.avatarFallback]}><AppIcon name="account" size={28} color={designTheme.COLORS.TEXT_SECONDARY} decorative /></View>}
                <Text style={themedS.agentName} numberOfLines={1}>{item.displayName}</Text>
                {selected && <AppIcon name="check" size={16} color={designTheme.COLORS.WARNING} decorative />}
                {unavailable && <Text style={themedS.caption} numberOfLines={1}>{t("party_page.unavailable", { defaultValue: "Unavailable" })}</Text>}
              </SignalPress>;
            }} />
          <ValorantButton title={t("party_page.lock_agent", { defaultValue: "Lock agent" })} variant="glass"
            onPress={() => { if (selectedAvailable && !busy) void guard.run("lock", onLock); }} loading={busy}
            disabled={busy || !selectedAvailable} style={themedS.primary} textStyle={themedS.primaryText}
            icon={<AppIcon name="lockAgent" size={22} color={designTheme.COLORS.PURE_WHITE} decorative />} />
        </View>
      </View>
    </Modal>
  );
}

export default AgentSelectModal;
