import { useAccountScreenData, type AccountScreenSession, type AccountScreenLoadResult } from "~/hooks/useAccountScreenData";
import { getPublicContracts, getValorantApiData, type PublicContractDefinition } from "~/services/valorant/public-api";
import { getVAPILang } from "~/utils/localization";
import { getContracts } from "~/utils/valorant-api";
import type { BattlePassSeasonDefinition } from "./model";

export type BattlePassData = {
  contracts: ContractsResponse | null;
  definitions: PublicContractDefinition[] | null;
  seasons: BattlePassSeasonDefinition[] | null;
  failed: boolean;
};

const EMPTY_DATA: BattlePassData = { contracts: null, definitions: null, seasons: null, failed: false };

/** Partial failures omit their source so the session-owned hook retains good data. */
export async function loadBattlePassData(session: AccountScreenSession): Promise<AccountScreenLoadResult<BattlePassData>> {
  const [contracts, definitions, seasons] = await Promise.allSettled([
    getContracts(session.accessToken, session.entitlementsToken, session.region, session.id),
    getPublicContracts(getVAPILang()),
    getValorantApiData<BattlePassSeasonDefinition[]>("seasons"),
  ]);
  const validContracts = contracts.status === "fulfilled" && contracts.value !== null && Array.isArray(contracts.value?.Contracts);
  const validDefinitions = definitions.status === "fulfilled" && Array.isArray(definitions.value);
  const validSeasons = seasons.status === "fulfilled" && Array.isArray(seasons.value);
  return {
    data: {
      ...(validContracts ? { contracts: contracts.value } : {}),
      ...(validDefinitions ? { definitions: definitions.value } : {}),
      ...(validSeasons ? { seasons: seasons.value } : {}),
      failed: !validContracts || !validDefinitions || !validSeasons,
    },
    errors: [contracts, definitions, seasons].flatMap((result) => result.status === "rejected" ? [result.reason as unknown] : []),
  };
}

export function useBattlePassData() {
  const { data, loading, reload, session } = useAccountScreenData(loadBattlePassData, EMPTY_DATA, "[battle-pass] fetch error:");
  return { ...data, loading, reload, session };
}
