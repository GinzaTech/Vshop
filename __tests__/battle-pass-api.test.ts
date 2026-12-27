import { loadBattlePassData } from "~/features/battle-pass/useBattlePassData";
import { publicHttpClient } from "~/services/http/clients";

jest.mock("~/hooks/useAccountScreenData", () => ({ useAccountScreenData: jest.fn() }));
jest.mock("~/services/http/clients", () => ({ publicHttpClient: { get: jest.fn() } }));
jest.mock("~/utils/localization", () => ({ getVAPILang: () => "vi-VN" }));
jest.mock("~/utils/valorant-api", () => ({ getContracts: jest.fn().mockResolvedValue({ Contracts: [], ActiveSpecialContract: "" }) }));

it("loads relation metadata from the public contracts and seasons endpoints without account headers", async () => {
  const seasons = [{ uuid: "act", type: "EAresSeasonType::Act" }];
  jest.mocked(publicHttpClient.get).mockImplementation(async (url) => ({
    data: { status: 200, data: url.endsWith("/seasons") ? seasons : [] },
  }));
  const result = await loadBattlePassData({ id: "account", region: "ap", accessToken: "access", entitlementsToken: "entitlements" });
  expect(publicHttpClient.get).toHaveBeenCalledTimes(2);
  expect(publicHttpClient.get).toHaveBeenCalledWith("https://valorant-api.com/v1/contracts", { params: { language: "vi-VN" } });
  expect(publicHttpClient.get).toHaveBeenCalledWith("https://valorant-api.com/v1/seasons", { params: undefined });
  expect(result.data).toMatchObject({ definitions: [], seasons, failed: false });
});
