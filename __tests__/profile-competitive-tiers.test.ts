import { buildCompetitiveRankSummary } from "~/utils/profile-rank";

const historical = { tiers: [
  { tier: 21, tierName: "IMMORTAL 1", smallIcon: "old" },
  { tier: 24, tierName: "RADIANT" },
] };
const current = { tiers: [
  ...[21, 22, 23].map(tier => ({ tier, tierName: `ASCENDANT ${tier - 20}`, smallIcon: `asc-${tier}` })),
  { tier: 24, tierName: "IMMORTAL 1", smallIcon: "immortal" },
  { tier: 27, tierName: "RADIANT" },
] };
let mockTables = [historical, current];
jest.mock("~/utils/valorant-assets", () => ({ getAssets: () => ({ competitiveTiers: mockTables }) }));

describe("competitive tier scale", () => {
  it.each([21, 22, 23])("resolves both name and icon for Ascendant tier %i", tier => {
    for (const tables of [[historical, current], [current, historical]]) {
      mockTables = tables;
      expect(buildCompetitiveRankSummary({
        LatestCompetitiveUpdate: { TierAfterUpdate: 21 },
        QueueSkills: { competitive: { SeasonalInfoBySeasonID: {
          act: { Rank: 24, SeasonHighestCompetitiveTier: tier },
        } } },
      })).toMatchObject({
        currentName: "Ascendant 1", currentIcon: "asc-21", peakTier: tier,
        peakName: `Ascendant ${tier - 20}`, peakIcon: `asc-${tier}`,
      });
    }
  });

  it("preserves real Immortal wins and ignores zero-win tiers", () => {
    expect(buildCompetitiveRankSummary({ QueueSkills: { competitive: {
      SeasonalInfoBySeasonID: { act: { WinsByTier: { "24": 1, "27": 0 } } },
    } } })).toMatchObject({ peakTier: 24, peakName: "Immortal 1", peakIcon: "immortal" });
  });
});
