import React from "react";
import { Text } from "react-native";
import { useUserStore } from "~/hooks/useUserStore";
import { useMatchPreferences } from "~/hooks/useMatchPreferences";
import { useRiotScreenSession, hasRiotScreenSession, isCurrentRiotScreenSession } from "~/hooks/useRiotScreenSession";
import { MATCH_SPACING } from "~/constants/MatchTheme";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { useTranslation } from "~/hooks/useAppTranslation";
import { getCompetitiveMMR } from "~/utils/valorant-api";
import { buildCompetitiveRankSummary } from "~/utils/profile-rank";
import { getSessionGeneration } from "~/utils/session-operations";

// This is the selected player's career peak, separate from their tier on match day.
export function MatchPeak({ subject }: { subject: string }) {
  const enabled = useMatchPreferences(state => state.values.peak);
  const session = useRiotScreenSession(useUserStore(state => state.user));
  const { t } = useTranslation();
  const { COLORS } = useDesignSystem();
  const generation = getSessionGeneration();
  const [result, setResult] = React.useState<{ subject: string; generation: number; session: typeof session; name: string }>();
  React.useEffect(() => {
    if (!enabled || !subject || !hasRiotScreenSession(session)) return;
    let active = true;
    const current = () => active && generation === getSessionGeneration() && isCurrentRiotScreenSession(session);
    void getCompetitiveMMR(session.accessToken, session.entitlementsToken, session.region, subject, { isCurrent: current })
      .then(mmr => {
        if (!current()) return;
        const rank = buildCompetitiveRankSummary(mmr);
        if (rank?.peakTier) setResult({ subject, generation, session, name: rank.peakName });
        else setResult(undefined);
      }).catch(() => { if (current()) setResult(undefined); });
    return () => { active = false; };
  }, [enabled, generation, session, subject]);
  if (!enabled || result?.session !== session || result.generation !== generation || result.subject !== subject) return null;
  return <Text style={{ color: COLORS.TEXT_PRIMARY, fontWeight: "700", marginTop: MATCH_SPACING.sm, marginHorizontal: MATCH_SPACING.lg }}>
    {t("profile_page.peak_rank")} · {result.name}
  </Text>;
}
