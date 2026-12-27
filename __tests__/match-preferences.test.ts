import { useMatchPreferences } from "~/hooks/useMatchPreferences";
import { presenceRounds } from "~/features/combat/live-rounds";

const mockSave = jest.fn(async (_key: string, _value: string) => undefined);
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true, default: { getItem: async () => JSON.stringify({ peak: false, score: "invalid" }), setItem: mockSave },
}));

it("merges saved switches with early taps and serializes dependent settings", async () => {
  const { toggle, hydrate } = useMatchPreferences.getState();
  toggle("autoOpen");
  await hydrate();
  expect(useMatchPreferences.getState().values).toMatchObject({ peak: false, score: true, autoOpen: true, detect: true });
  toggle("activity");
  toggle("detect");
  for (let i = 0; i < 30; i++) await Promise.resolve();
  expect(mockSave).toHaveBeenCalledTimes(3);
  expect(JSON.parse(mockSave.mock.calls[2][1])).toEqual({ detect: false, autoOpen: false, peak: false, activity: false, score: true });
});

const context = { matchId: "game", team: "Red", party: "party", map: "map" };
const raw = { sessionLoopState: "INGAME", isPartyOwner: true, partyId: "party",
  partyOwnerMatchMap: "map", partyOwnerMatchScoreAllyTeam: 0, partyOwnerMatchScoreEnemyTeam: 5 };
it("accepts an explicit zero and the actual team from a scoped score", () => {
  expect(presenceRounds(raw, context)).toEqual({ selfTeamId: "Red", enemyTeamId: "Blue", allyRoundsWon: 0, enemyRoundsWon: 5 });
  expect(presenceRounds({ matchPresenceData: raw }, context)).toEqual(presenceRounds(raw, context));
});
it.each([{ isPartyOwner: false }, { partyId: "other" }, { partyOwnerMatchMap: "other" },
  { matchId: "other" }, { sessionLoopState: "PREGAME" }, { partyOwnerMatchScoreEnemyTeam: -1 },
  { partyOwnerMatchScoreEnemyTeam: "0" }])("rejects unrelated or invalid score %p", patch => {
  expect(presenceRounds({ ...raw, ...patch }, context)).toBeNull();
});
