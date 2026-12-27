import { useEffect, useState } from "react";
import type { CombatSessionSnapshot } from "~/hooks/useCombatStore";
import type { RiotScreenSession } from "~/hooks/useRiotScreenSession";
import { getSessionGeneration } from "~/utils/session-operations";
import type { MatchScore } from "./match-score";

type Update = { subject: string; region?: string; payload: unknown };
const listeners = new Set<(event: Update) => void>();
export function notifyOwnPresence(event: Update) {
  listeners.forEach(listener => listener(event));
}
const fields = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? value as Record<string, unknown> : {};
const valid = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

// Party scores describe the party owner. Never attribute a friend's score
// or an unrelated party leader's match to the local player.
export function presenceRounds(payload: unknown, context: {
  matchId: string; map: string; party: string | null; team: string;
}): MatchScore | null {
  const data = fields(payload);
  const match = fields(data.matchPresenceData);
  const party = fields(data.partyPresenceData);
  const source = { ...data, ...party, ...match };
  if (source.sessionLoopState !== "INGAME" || source.isPartyOwner !== true ||
    (context.team !== "Blue" && context.team !== "Red")) return null;
  const id = source.matchId ?? source.matchID;
  if (id != null ? id !== context.matchId :
    !context.party || context.party !== source.partyId || !context.map ||
    (source.partyOwnerMatchMap ?? source.matchMap) !== context.map) return null;
  const ally = source.partyOwnerMatchScoreAllyTeam;
  const enemy = source.partyOwnerMatchScoreEnemyTeam;
  return valid(ally) && valid(enemy) ? {
    selfTeamId: context.team, enemyTeamId: context.team === "Blue" ? "Red" : "Blue",
    allyRoundsWon: ally, enemyRoundsWon: enemy,
  } : null;
}

export function useLiveRounds(session: RiotScreenSession, snapshot: CombatSessionSnapshot,
  enabled: boolean, team: string | undefined, verified: MatchScore | null) {
  const { matchId, partyId: party } = snapshot;
  const map = snapshot.currentGameMatch?.MapID;
  const generation = getSessionGeneration();
  const [last, setLast] = useState<{ session: RiotScreenSession; matchId: string; generation: number; score: MatchScore }>();
  useEffect(() => {
    setLast(undefined);
    if (!enabled || !team || !matchId || !map) return;
    const listen = ({ subject, region, payload }: Update) => {
      if (generation !== getSessionGeneration() || session.id.toLowerCase() !== subject.toLowerCase() ||
          region?.toLowerCase() !== session.region.toLowerCase()) return;
      const score = presenceRounds(payload, { matchId, map, party, team });
      if (score) setLast({ session, matchId, generation, score });
    };
    listeners.add(listen);
    return () => { listeners.delete(listen); };
  }, [session, generation, matchId, team, map, party, enabled]);
  if (!enabled) return null;
  if (!last || last.session !== session || last.generation !== generation ||
      last.matchId !== matchId || last.score.selfTeamId !== team) return verified;
  const score = last.score;
  return verified && (verified.allyRoundsWon >= score.allyRoundsWon &&
    verified.enemyRoundsWon >= score.enemyRoundsWon) ? verified : score;
}
