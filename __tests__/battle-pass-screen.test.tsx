import React from "react";
import { Text } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import BattlePassScreen from "~/app/(authenticated)/battle_pass";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import ValorantButton from "~/components/ui/ValorantButton";
import { defaultUser } from "~/utils/valorant-user";

const mockUserState = { user: defaultUser };
const mockContracts = jest.fn();
const mockDefinitions = jest.fn();
const mockSeasons = jest.fn();
jest.mock("~/hooks/useUserStore", () => ({ useUserStore: Object.assign(
  (selector: (state: typeof mockUserState) => unknown) => selector(mockUserState), { getState: () => mockUserState },
) }));
jest.mock("~/utils/valorant-api", () => ({ getContracts: (...args: unknown[]) => mockContracts(...args) }));
jest.mock("~/services/valorant/public-api", () => ({ getPublicContracts: (...args: unknown[]) => mockDefinitions(...args), getValorantApiData: (...args: unknown[]) => mockSeasons(...args) }));
jest.mock("~/utils/storage", () => ({ getStoredItem: jest.fn(), setStoredItem: jest.fn(), removeStoredItem: jest.fn() }));
jest.mock("~/utils/localization", () => ({ getVAPILang: () => "en-US" }));
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: (key: string, values?: { value: string }) => values ? `${key}: ${values.value}` : key }) }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock("~/components/ui/GlassCard", () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => children }));
jest.mock("~/components/ui/ValorantButton", () => ({ __esModule: true, default: "ValorantButton" }));

const payload = (id = "pass") => ({
  Contracts: [{ ContractDefinitionID: id, ProgressionLevelReached: 12, ProgressionTowardsNextLevel: 3456,
    ContractProgression: { TotalProgressionEarned: 98765 } }], ActiveSpecialContract: id,
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

describe("Battle Pass screen data lifecycle", () => {
  let renderer: TestRenderer.ReactTestRenderer;
  let errorLog: jest.SpyInstance;
  const text = () => renderer.root.findAllByType(Text).map((node) => node.props.children);
  const mount = async () => { await act(async () => { renderer = TestRenderer.create(<BattlePassScreen />); }); };
  const refresh = async () => { await act(async () => { await renderer.root.findByType(AppRefreshControl).props.onRefresh(); }); };
  beforeEach(() => {
    jest.resetAllMocks();
    errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
    mockUserState.user = { ...defaultUser, id: "a", region: "ap", accessToken: "access-a", entitlementsToken: "ent-a" };
    mockContracts.mockResolvedValue(payload());
    mockDefinitions.mockResolvedValue(["pass", "other"].map((uuid) => ({ uuid, displayName: uuid, content: { relationType: "Season", relationUuid: "act" } })));
    mockSeasons.mockResolvedValue([{ uuid: "act", type: "EAresSeasonType::Act" }]);
  });
  afterEach(() => { act(() => renderer?.unmount()); errorLog.mockRestore(); });

  it("keeps pull-to-refresh mounted during loading, then renders actual progress", async () => {
    const pending = deferred<ReturnType<typeof payload>>();
    mockContracts.mockReturnValueOnce(pending.promise);
    await mount();
    expect(text()).toContain("battle_pass_page.loading");
    expect(renderer.root.findByType(AppRefreshControl)).toBeDefined();
    await act(async () => { pending.resolve(payload()); });
    expect(text()).toContain("pass");
    expect(text()).toContain("battle_pass_page.level: 12");
    expect(text()).toContain("battle_pass_page.next_level_xp: 3,456");
    expect(mockContracts).toHaveBeenCalledWith("access-a", "ent-a", "ap", "a");
    expect(mockDefinitions).toHaveBeenCalledWith("en-US");
    expect(mockSeasons).toHaveBeenCalledWith("seasons");
  });
  it("shows an empty state only after successful data loads", async () => {
    mockContracts.mockResolvedValue({ Contracts: [], ActiveSpecialContract: "" });
    await mount();
    expect(text()).toContain("battle_pass_page.empty_title");
    await refresh();
    expect(mockContracts).toHaveBeenCalledTimes(2);
  });
  it("shows metadata unavailable for unmatched contracts without guessing", async () => {
    mockDefinitions.mockResolvedValue([]);
    await mount();
    expect(text()).toContain("battle_pass_page.unavailable_title");
    expect(text()).not.toContain("pass");
  });
  it("handles null Riot responses as errors and retries successfully", async () => {
    mockContracts.mockResolvedValueOnce(null);
    await mount();
    expect(text()).toContain("battle_pass_page.error_title");
    await act(async () => { await renderer.root.findByType(ValorantButton).props.onPress(); });
    expect(text()).toContain("pass");
    expect(text()).not.toContain("battle_pass_page.error_title");
  });
  it.each(["contracts", "metadata", "seasons"])("retains good progress on %s failure and clears warning after refresh", async (source) => {
    await mount();
    (source === "contracts" ? mockContracts : source === "metadata" ? mockDefinitions : mockSeasons).mockRejectedValueOnce(new Error("offline"));
    await refresh();
    expect(text()).toContain("pass");
    expect(text()).toContain("battle_pass_page.refresh_error");
    await refresh();
    expect(text()).not.toContain("battle_pass_page.refresh_error");
  });
  it.each([false, true])("does not show metadata warnings for onboarding alongside Battle Pass: %s", async (includePass) => {
    const onboardingId = "a3dd5293-4b3d-46de-a6d7-4493f0530d9b";
    mockContracts.mockResolvedValue({ ...payload(), Contracts: [...payload(onboardingId).Contracts, ...(includePass ? payload().Contracts : [])] });
    mockDefinitions.mockResolvedValue([
      { uuid: onboardingId, displayName: "Onboarding", content: { relationType: null, relationUuid: null } },
      { uuid: "pass", displayName: "pass", content: { relationType: "Season", relationUuid: "act" } },
    ]);
    await mount();
    expect(text()).toContain(includePass ? "pass" : "battle_pass_page.empty_title");
    expect(text()).not.toContain("battle_pass_page.unavailable_title");
    expect(text()).not.toContain("battle_pass_page.metadata_incomplete");
  });
  it("shows empty for Closed Beta with a known null season type", async () => {
    mockSeasons.mockResolvedValueOnce([{ uuid: "act", type: null }]);
    await mount();
    expect(text()).toContain("battle_pass_page.empty_title");
    expect(text()).not.toContain("pass");
  });
  it("shows error when required season metadata fails on first load and can retry", async () => {
    mockSeasons.mockRejectedValueOnce(new Error("offline"));
    await mount();
    expect(text()).toContain("battle_pass_page.error_title");
    expect(text()).not.toContain("pass");
    await refresh();
    expect(text()).toContain("pass");
  });
  it("ignores delayed old-account responses and clears data on logout", async () => {
    const pending = deferred<ReturnType<typeof payload>>();
    mockContracts.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(payload("other"));
    await mount();
    mockUserState.user = { ...mockUserState.user, id: "b", accessToken: "access-b" };
    await act(async () => { renderer.update(<BattlePassScreen />); });
    await act(async () => { pending.resolve(payload()); });
    expect(text()).toContain("other");
    expect(text()).not.toContain("pass");
    mockUserState.user = defaultUser;
    await act(async () => { renderer.update(<BattlePassScreen />); });
    expect(text()).not.toContain("other");
    expect(text()).toContain("battle_pass_page.session_required_title");
    expect(renderer.root.findByType(AppRefreshControl)).toBeDefined();
  });
});
