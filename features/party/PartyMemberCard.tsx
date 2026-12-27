import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import React from "react";
import { Switch, Text, View } from "react-native";
import { useTranslation } from "~/hooks/useAppTranslation";
import { CachedImage } from "~/components/CachedImage";
import AppIcon from "~/components/ui/AppIcon";

import type { PartyMemberView, PartyActions } from "./party-types";
import { partyStyles as s } from "./party.styles";

type Props = { member: PartyMemberView; disabled: boolean; busy: boolean; onReady: PartyActions["onReady"] };

export default function PartyMemberCard({ member, disabled, busy, onReady }: Props) {
  const designTheme = useDesignSystem();
  const themedS = useThemeValue(s);
  const { t } = useTranslation();
  const name = member.name || t("party_page.name_unavailable", { defaultValue: "Name unavailable" });
  const readyLabel = member.ready ? t("party_page.ready", { defaultValue: "Ready" })
    : t("party_page.not_ready", { defaultValue: "Not ready" });
  const levelLabel = member.level == null ? t("party_page.level_unavailable", { defaultValue: "Level unavailable" })
    : t("party_page.level", { defaultValue: "Level {{level}}", level: member.level });
  const pingLabel = member.pingMs == null ? t("party_page.ping_unavailable", { defaultValue: "Ping unavailable" })
    : t("party_page.ping", { defaultValue: "{{ping}} ms", ping: member.pingMs });
  const rankLabel = !member.rankName ? t("party_page.rank_unavailable", { defaultValue: "Rank unavailable" })
    : member.rr == null ? member.rankName
      : t("party_page.rank_rr", { defaultValue: "{{rank}} · {{rr}} RR", rank: member.rankName, rr: member.rr });
  return (
    <View testID={`party-member-${member.id}`} style={themedS.memberProfile}>
      {member.avatarUrl ? <CachedImage source={{ uri: member.avatarUrl }} cacheId={`party-member:${member.id}:${member.avatarUrl}`}
        style={themedS.avatar} contentFit="cover" accessible={false} />
        : <View style={[themedS.avatar, themedS.avatarFallback]}><AppIcon name="account" size={18} color={designTheme.COLORS.TEXT_SECONDARY} decorative /></View>}
      <View style={themedS.flexible}>
        <View style={themedS.nameRow}>
          <Text style={themedS.memberName} numberOfLines={1}>{name}</Text>
          {!!member.tag && <Text style={themedS.memberCaption} numberOfLines={1}>{member.tag.startsWith("#") ? member.tag : `#${member.tag}`}</Text>}
          {member.isLeader && <AppIcon name="rank" size={14} color={designTheme.COLORS.STATUS_AWAY}
            label={t("party_page.leader", { defaultValue: "Party leader" })} />}
          {member.ready && <AppIcon name="ready" size={14} color={designTheme.COLORS.SUCCESS} decorative />}
          {member.isSelf && <View style={themedS.badge}><Text style={themedS.badgeText}>{t("party_page.you", { defaultValue: "YOU" })}</Text></View>}
        </View>
        <View style={themedS.metadata}>
          <Text style={themedS.memberCaption}>{levelLabel}</Text>
          <Text style={themedS.memberCaption}>{pingLabel}</Text>
          <Text style={themedS.memberCaption}>{readyLabel}</Text>
        </View>
      </View>
      {member.isSelf && <View style={themedS.readyTouch}>
        <Switch style={themedS.readyTouch} value={member.ready} onValueChange={ready => { if (!disabled) void onReady(ready); }} disabled={disabled}
          accessibilityRole="switch" accessibilityLabel={t("party_page.ready", { defaultValue: "Ready" })}
          accessibilityState={{ checked: member.ready, disabled, busy }}
          trackColor={{ false: designTheme.COLORS.SURFACE_MUTED, true: designTheme.COLORS.WARNING }} thumbColor={designTheme.COLORS.PURE_WHITE} />
      </View>}
      <View testID={`party-rank-${member.id}`} style={themedS.rank} accessible
        accessibilityRole="image" accessibilityLabel={rankLabel}>
        {member.rankIconUrl
          ? <CachedImage source={{ uri: member.rankIconUrl }} cacheId={`party-rank:${member.rankIconUrl}`}
            style={themedS.rankIcon} contentFit="contain" accessible={false} />
          : <AppIcon name="unknown" size={20} color={designTheme.COLORS.TEXT_SECONDARY} decorative />}
      </View>
    </View>
  );
}
