import type { PublicContractDefinition } from "~/services/valorant/public-api";

type AccountContracts = Pick<ContractsResponse, "Contracts" | "ActiveSpecialContract">;

export type BattlePassSeasonDefinition = { uuid: string; type?: string | null };

export type BattlePassProgress = {
  id: string;
  title: string;
  active: boolean;
  level: number | null;
  earnedXp: number | null;
  nextLevelXp: number | null;
};

const normalizeId = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase() : "";
const progression = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;

/** Season relations must resolve to an Act: Closed Beta is a Season with null type. */
export function selectBattlePasses(
  contracts: AccountContracts | null,
  definitions: readonly PublicContractDefinition[],
  seasons: readonly BattlePassSeasonDefinition[],
): { passes: BattlePassProgress[]; unresolvedCount: number } {
  const byId = new Map(definitions.filter((item) => item && normalizeId(item.uuid))
    .map((item) => [normalizeId(item.uuid), item]));
  const activeId = normalizeId(contracts?.ActiveSpecialContract);
  const seasonsById = new Map(seasons.filter((season) => season && normalizeId(season.uuid))
    .map((season) => [normalizeId(season.uuid), season]));
  const seen = new Set<string>();
  let unresolvedCount = 0;
  const passes = (contracts?.Contracts ?? []).flatMap((contract): BattlePassProgress[] => {
    const id = normalizeId(contract?.ContractDefinitionID);
    if (!id || seen.has(id)) return [];
    seen.add(id);
    const definition = byId.get(id);
    const relationType = definition?.content?.relationType;
    // Explicit null is valid metadata for onboarding, unlike an absent relation.
    if (relationType === null) return [];
    if (typeof relationType !== "string" || !relationType.trim()) { unresolvedCount += 1; return []; }
    if (relationType.trim().toLowerCase() !== "season" || !definition) return [];
    const season = seasonsById.get(normalizeId(definition.content?.relationUuid));
    if (!season || season.type === undefined) { unresolvedCount += 1; return []; }
    if (season.type !== "EAresSeasonType::Act") return [];
    return [{
      id: contract.ContractDefinitionID,
      title: typeof definition.displayName === "string" ? definition.displayName.trim() : "",
      active: id === activeId,
      level: progression(contract.ProgressionLevelReached),
      earnedXp: progression(contract.ContractProgression?.TotalProgressionEarned),
      nextLevelXp: progression(contract.ProgressionTowardsNextLevel),
    }];
  });
  return { passes: passes.sort((a, b) => Number(b.active) - Number(a.active)), unresolvedCount };
}
