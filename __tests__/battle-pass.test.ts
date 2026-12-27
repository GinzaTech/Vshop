import { selectBattlePasses as selectWithSeasons } from "~/features/battle-pass/model";
import type { PublicContractDefinition } from "~/services/valorant/public-api";

const entry = (id: string, level = 12, xp = 3456) => ({
  ContractDefinitionID: id, ProgressionLevelReached: level,
  ProgressionTowardsNextLevel: xp,
  ContractProgression: { TotalProgressionEarned: 98765, TotalProgressionEarnedVersion: 1, HighestRewardedLevel: {} },
});
const definition = (uuid: string, relationType = "Season"): PublicContractDefinition => ({
  uuid, displayName: `Pass ${uuid}`, content: { relationType, relationUuid: "season-id" },
});
const response = (Contracts: ReturnType<typeof entry>[], ActiveSpecialContract = "") => ({ Contracts, ActiveSpecialContract });
const seasons = [{ uuid: "season-id", type: "EAresSeasonType::Act" }, { uuid: "beta-season", type: null }];
const selectBattlePasses = (contracts: Parameters<typeof selectWithSeasons>[0], definitions: PublicContractDefinition[]) => selectWithSeasons(contracts, definitions, seasons);

describe("Battle Pass metadata selection", () => {
  it("excludes known null relations, alone or alongside an actual Battle Pass", () => {
    // Live public metadata: PLAY TO UNLOCK AGENTS, 2026-10-13.
    const onboarding = { uuid: "a3dd5293-4b3d-46de-a6d7-4493f0530d9b", displayName: "Localized onboarding", content: { relationType: null, relationUuid: null } };
    expect(selectBattlePasses(response([entry(onboarding.uuid)]), [onboarding])).toEqual({ passes: [], unresolvedCount: 0 });
    const mixed = selectBattlePasses(response([entry(onboarding.uuid), entry("real")]), [onboarding, definition("real")]);
    expect(mixed.passes.map((pass) => pass.id)).toEqual(["real"]);
    expect(mixed.unresolvedCount).toBe(0);
  });
  it("excludes Closed Beta through related season type, regardless of display name or premium price", () => {
    // Closed Beta actually has premiumVPCost: 1; price > 0 is not a valid discriminator.
    const beta = { ...definition("4ef7ddda-4b73-c349-ee84-e8a9794613b5"), displayName: "Any localized name",
      content: { relationType: "Season", relationUuid: "beta-season", premiumVPCost: 1 } };
    expect(selectBattlePasses(response([entry(beta.uuid)], beta.uuid), [beta])).toEqual({ passes: [], unresolvedCount: 0 });
    expect(selectBattlePasses(response([entry(beta.uuid), entry("real")]), [beta, definition("real")]).passes.map((pass) => pass.id)).toEqual(["real"]);
  });
  it("keeps absent relation or season metadata unresolved rather than assuming non-Battle-Pass", () => {
    expect(selectBattlePasses(response([entry("missing")]), [{ uuid: "missing", displayName: "Missing" }]).unresolvedCount).toBe(1);
    expect(selectWithSeasons(response([entry("real")]), [definition("real")], []).unresolvedCount).toBe(1);
    expect(selectBattlePasses(response([entry("unknown-season")]), [{ ...definition("unknown-season"), content: { relationType: "Season" } }]).unresolvedCount).toBe(1);
  });
  it("joins exact IDs and season metadata, never UUID prefixes or active status alone", () => {
    const result = selectBattlePasses(response([entry("79cf2ea0-fake"), entry("real"), entry("event"), entry("agent")], "event"),
      [definition("real"), definition("event", "Event"), definition("agent", "Agent")]);
    expect(result.passes.map((pass) => pass.id)).toEqual(["real"]);
    expect(result.unresolvedCount).toBe(1);
    expect(result.passes[0]).toMatchObject({ level: 12, earnedXp: 98765, nextLevelXp: 3456, active: false });
  });
  it("normalizes casing and prioritizes the active season without mutating inputs", () => {
    const contracts = Object.freeze([entry("old"), entry("NEW")]);
    const result = selectBattlePasses(response([...contracts], "new"), [definition("old"), definition("new", " season ")]);
    expect(result.passes.map((pass) => pass.id)).toEqual(["NEW", "old"]);
    expect(result.passes[0].active).toBe(true);
    expect(contracts[0].ContractDefinitionID).toBe("old");
  });
  it("keeps zero progress, rejects malformed numbers and never invents XP requirements", () => {
    const result = selectBattlePasses(response([entry("zero", 0, 0), entry("bad", -1, NaN)]), [definition("zero"), definition("bad")]);
    expect(result.passes[0]).toMatchObject({ level: 0, nextLevelXp: 0 });
    expect(result.passes[1]).toMatchObject({ level: null, nextLevelXp: null });
    expect(result.passes[0]).not.toHaveProperty("percent");
    expect(result.passes[0]).not.toHaveProperty("xpRequired");
  });
  it("distinguishes empty from unmatched metadata and deduplicates account entries", () => {
    expect(selectBattlePasses(null, [])).toEqual({ passes: [], unresolvedCount: 0 });
    expect(selectBattlePasses(response([entry("missing")]), []).unresolvedCount).toBe(1);
    expect(selectBattlePasses(response([entry("a"), entry("A")]), [definition("a")]).passes).toHaveLength(1);
    expect(selectBattlePasses(response([entry("event")]), [definition("event", "Event")]).passes).toEqual([]);
  });
});
