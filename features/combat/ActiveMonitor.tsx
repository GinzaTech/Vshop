import { useLiveRounds } from "./live-rounds";
import React from "react";
import { StyleSheet, Text } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useMatchPreferences } from "~/hooks/useMatchPreferences";
import { useUserStore } from "~/hooks/useUserStore";
import { useCombatStore } from "~/hooks/useCombatStore";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useRiotScreenSession, hasRiotScreenSession, isCurrentRiotScreenSession } from "~/hooks/useRiotScreenSession";
import { getSessionGeneration } from "~/utils/session-operations";
import ContentCardTouchable from "~/components/ui/ContentCardTouchable";
import { useCombatSnapshot } from "./useCombatSnapshot";
import { useCombatPoll } from "./useCombatPoll";
import { useCombatScreenActivity } from "./useCombatScreenActivity";
import { useCombatMatchData } from "./useCombatMatchPerformance";

export default function ActiveMonitor({ paused }: { paused: boolean }) {
  const session = useRiotScreenSession(useUserStore(s => s.user));
  const snapshot = useCombatSnapshot(session);
  const preferences = useMatchPreferences(s => s.values);
  const { COLORS } = useDesignSystem();
  const { t } = useTranslation();
  const activity = useCombatScreenActivity();
  const router = useRouter();
  const path = usePathname();
  const owner = session.region + "|" + session.id;
  const generation = getSessionGeneration();
  const opened = React.useRef<string | null>(null);
  const match = snapshot.currentGameMatch;
  const live = snapshot.state === "live" && match?.MatchID === snapshot.matchId;
  const self = match?.Players?.find(player => player.Subject === session.id);
  const key = owner + "|" + snapshot.matchId;
  const dedicated = path === "/combat" || path === "/combat_session";
  const enabled = !dedicated && !paused && activity.isActive && hasRiotScreenSession(session);
  const { isActiveNow } = activity;
  const current = React.useCallback(() => isActiveNow() && generation === getSessionGeneration() &&
    isCurrentRiotScreenSession(session), [generation, session, isActiveNow]);
  const request = React.useCallback(() => useCombatStore.getState().fetchSession(session), [session]);
  const [verified, setVerified] = React.useState<typeof snapshot | null>(null);
  useCombatPoll({ enabled, repeat: true, intervalMs: snapshot.state === "idle" ? 15000 : 6000,
    request, onResult: setVerified, isCurrent: current });
  React.useEffect(() => {
    if (!enabled) setVerified(null);
    if (!live || !self || !snapshot.matchId) return;
    if (path === "/combat_session") opened.current = key;
    if (enabled && current() && verified === snapshot && preferences.autoOpen && opened.current !== key) {
      opened.current = key;
      router.push("/combat_session");
    }
  }, [enabled, current, verified, snapshot, live, key, path, preferences.autoOpen, router, self]);

  const visible = enabled && verified === snapshot && current();
  const showLive = visible && preferences.activity && live && Boolean(self);
  const { score: verifiedScore } = useCombatMatchData(session, "", match?.MatchID,
    showLive && preferences.score, activity, self?.TeamID);
  const score = useLiveRounds(session, snapshot, showLive && preferences.score, self?.TeamID, verifiedScore);
  const members = snapshot.party?.Members ?? [];
  const count = members.some(member => member.Subject === session.id) ? members.length : 0;
  const label = showLive ? t("match_preferences.live")
    : snapshot.state === "pregame" ? t("match_preferences.pregame")
    : snapshot.state === "idle" && count > 1 ? t("match_preferences.party", { count }) : null;
  if (!visible || !label) return null;
  return <ContentCardTouchable accessibilityRole="button" testID="match-activity"
    onPress={() => {
      if (!current()) return;
      if (live) opened.current = key;
      router.push(live ? "/combat_session" : "/combat");
    }} style={[styles.bar, { backgroundColor: COLORS.SURFACE, borderColor: COLORS.BORDER }]}>
    <Text style={{ color: COLORS.SIGNAL_TEXT, fontWeight: "700" }}>{label}</Text>
    {score && <Text style={{ color: COLORS.TEXT_PRIMARY, fontWeight: "800" }}>{score.allyRoundsWon} : {score.enemyRoundsWon}</Text>}
  </ContentCardTouchable>;
}

const styles = StyleSheet.create({
  bar: { minHeight: 44, marginHorizontal: 14, marginVertical: 4, paddingHorizontal: 16,
    borderRadius: 16, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
