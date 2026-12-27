import { SignalPress } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import React from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";
import { CachedImage } from "~/components/CachedImage";
import EmptyStateCard from "~/components/ui/EmptyStateCard";
import AppIcon from "~/components/ui/AppIcon";

import type { PartyActions, PartyFriendView } from "./party-types";
import { partyStyles as s } from "./party.styles";

type Props = {
  friends: readonly PartyFriendView[];
  connectionStatus: string;
  disabled: boolean;
  inviting: boolean;
  onInvite: PartyActions["onInvite"];
  onAllFriends: PartyActions["onAllFriends"];
};

export default function PartyFriendRail({ friends, connectionStatus, disabled, inviting, onInvite, onAllFriends }: Props) {
  const designTheme = useDesignSystem();
  const themedS = useThemeValue(s);
  const { t } = useTranslation();
  const connected = ["authenticated", "connected"].includes(connectionStatus.toLowerCase());
  return (
    <View style={themedS.section}>
      <View style={themedS.spread}>
        <Text accessibilityRole="header" style={themedS.sectionTitle}>{t("party_page.online_friends", { defaultValue: "Online friends" })}</Text>
        <SignalPress accessibilityRole="button" accessibilityLabel={t("party_page.all_friends", { defaultValue: "All friends" })}
          onPress={onAllFriends} style={themedS.link}>
          <View style={themedS.row}><Text style={themedS.accentText}>{t("party_page.all_friends", { defaultValue: "All friends" })}</Text>
            <AppIcon name="chevronRight" size={16} color={designTheme.COLORS.WARNING} decorative /></View>
        </SignalPress>
      </View>
      {!connected && friends.length > 0 && <Text style={themedS.secondary}>{t("party_page.friends_unavailable", { defaultValue: "Friends unavailable" })}</Text>}
      {inviting && <View style={themedS.row} accessibilityLiveRegion="polite"><ActivityIndicator color={designTheme.COLORS.WARNING} />
        <Text style={themedS.secondary}>{t("party_page.inviting", { defaultValue: "Sending invitation…" })}</Text></View>}
      <FlatList horizontal data={friends} keyExtractor={item => item.id} showsHorizontalScrollIndicator={false}
        contentContainerStyle={themedS.friendList}
        ListEmptyComponent={<EmptyStateCard variant="flat" style={themedS.card} title={connected
          ? t("party_page.no_friends", { defaultValue: "No online friends" })
          : t("party_page.friends_unavailable", { defaultValue: "Friends unavailable" })} />}
        renderItem={({ item }) => {
          const blocked = disabled || !connected || !item.canInvite;
          const name = item.name || t("party_page.name_unavailable", { defaultValue: "Name unavailable" });
          const presenceLabel = item.presence === "available" ? t("party_page.available", { defaultValue: "Available" })
            : item.presence === "busy" ? t("party_page.busy", { defaultValue: "Busy" }) : t("party_page.away", { defaultValue: "Away" });
          const presenceColor = item.presence === "available" ? designTheme.COLORS.SUCCESS : item.presence === "busy" ? designTheme.COLORS.STATUS_BUSY : designTheme.COLORS.STATUS_AWAY;
          const activityKey = item.activityLabel === "MENUS" ? "friends_page.in_menu"
            : item.activityLabel === "INGAME" ? "friends_page.in_game"
              : item.activityLabel === "PREGAME" ? "friends_page.in_pregame" : null;
          const activityText = activityKey ? t(activityKey, { defaultValue: item.activityLabel }) : item.activityLabel || presenceLabel;
          return <View style={themedS.friendCard}>
            <SignalPress accessibilityRole="button" accessibilityLabel={t("party_page.invite_friend", { defaultValue: "Invite {{name}}", name })}
              accessibilityHint={t("party_page.invite_hint", { defaultValue: "Sends a party invitation" })}
              accessibilityValue={{ text: presenceLabel }} accessibilityState={{ disabled: blocked, busy: inviting }} disabled={blocked}
              onPress={() => { if (!blocked) void onInvite(item.id); }} style={blocked && themedS.disabled}>
              {item.avatarUrl ? <CachedImage source={{ uri: item.avatarUrl }} cacheId={`party-friend:${item.id}:${item.avatarUrl}`}
                style={themedS.friendAvatar} contentFit="cover" accessible={false} />
                : <View style={[themedS.friendAvatar, themedS.avatarFallback]}><AppIcon name="account" size={24} color={designTheme.COLORS.TEXT_SECONDARY} decorative /></View>}
              <View style={[themedS.presence, { backgroundColor: presenceColor }]} />
            </SignalPress>
            <Text style={themedS.friendName} numberOfLines={1}>{name}</Text>
            <Text style={themedS.friendStatus} numberOfLines={2}>{activityText}</Text>
          </View>;
        }} />
    </View>
  );
}
