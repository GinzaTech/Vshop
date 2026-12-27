import {
  ReauthenticationRequiredError,
  buildAuthenticatedUserWithOutcomes,
  renewAuthenticatedSession,
} from "~/utils/auth-session";
import { defaultUser } from "~/utils/valorant-api";
import { getBalances, getProgress, getShop, getUsername } from "~/utils/valorant-api";

const mockFetchVersion = jest.fn();
const mockReAuth = jest.fn();
const mockGetUserId = jest.fn();
const mockGetEntitlementsToken = jest.fn();

jest.mock("~/utils/valorant-assets", () => ({
  fetchVersion: (...args: unknown[]) => mockFetchVersion(...args),
  loadAgent: async () => undefined,
  loadAssets: async () => undefined,
}));
jest.mock("~/utils/misc", () => ({
  getAccessTokenFromUri: () => "renewed-access",
  getIdTokenFromUri: () => "renewed-id",
  normalizeValorantShard: (region?: string | null) => region || "ap",
}));
jest.mock("~/utils/valorant-api", () => ({
  defaultUser: {
    id: "",
    name: "",
    TagLine: "",
    region: "ap",
    accessToken: "",
    idToken: "",
    entitlementsToken: "",
    shops: { main: [], bundles: [], nightMarket: [], accessory: [] },
    balances: { vp: 0, rad: 0, kc: 0 },
    progress: { level: 0, xp: 0 },
  },
  getBalances: jest.fn(),
  getEntitlementsToken: (...args: unknown[]) =>
    mockGetEntitlementsToken(...args),
  getRiotClientVersionForRequests: () => "fallback-version",
  getProgress: jest.fn(),
  getRiotGeo: jest.fn().mockResolvedValue(null),
  getShop: jest.fn(),
  getUserId: (...args: unknown[]) => mockGetUserId(...args),
  getUsername: jest.fn(),
  parseShop: jest.fn(),
  reAuth: (...args: unknown[]) => mockReAuth(...args),
}));

describe("Riot session renewal identity", () => {
  beforeEach(() => {
    mockFetchVersion.mockResolvedValue("current-version");
    mockReAuth.mockResolvedValue({
      data: { response: { parameters: { uri: "https://callback" } } },
    });
    mockGetEntitlementsToken.mockResolvedValue("renewed-entitlements");
  });

  it("rejects a global Riot cookie that belongs to another saved account", async () => {
    mockGetUserId.mockReturnValue("account-b");

    await expect(
      renewAuthenticatedSession({ ...defaultUser, id: "account-a" })
    ).rejects.toBeInstanceOf(ReauthenticationRequiredError);
    expect(mockGetEntitlementsToken).not.toHaveBeenCalled();
  });

  it("accepts a renewed token for the expected account", async () => {
    mockGetUserId.mockReturnValue("ACCOUNT-A");

    await expect(
      renewAuthenticatedSession({ ...defaultUser, id: "account-a" })
    ).resolves.toMatchObject({
      id: "ACCOUNT-A",
      accessToken: "renewed-access",
      idToken: "renewed-id",
      entitlementsToken: "renewed-entitlements",
    });
  });

  it.each(["auth", "multifactor"])("requires interaction for Riot response type %s", async (type) => {
    mockReAuth.mockResolvedValue({ data: { type } });
    await expect(renewAuthenticatedSession({ ...defaultUser, id: "account-a" }))
      .rejects.toBeInstanceOf(ReauthenticationRequiredError);
  });

  it.each([undefined, "<html>Gateway unavailable</html>", { type: "unexpected" }])(
    "does not log out for an unexpected renewal response %s", async (data) => {
      mockReAuth.mockResolvedValue({ data });
      await expect(renewAuthenticatedSession({ ...defaultUser, id: "account-a" }))
        .rejects.not.toBeInstanceOf(ReauthenticationRequiredError);
    }
  );

  it.each([429, 503, 403])("keeps HTTP %s renewal errors recoverable", async (status) => {
    const error = { response: { status } };
    mockReAuth.mockRejectedValue(error);
    await expect(renewAuthenticatedSession({ ...defaultUser, id: "account-a" })).rejects.toBe(error);
  });
});

describe("authenticated snapshot source outcomes", () => {
  it("passes the storefront receipt time to parsing even when a sibling account request resolves later", async () => {
    mockGetUserId.mockReturnValue("account-a");
    mockGetEntitlementsToken.mockResolvedValue("entitlements");
    jest.mocked(getUsername).mockResolvedValue({ GameName: "Player", TagLine: "TAG" });
    const shop = {} as StorefrontResponse;
    jest.mocked(getShop).mockResolvedValue(shop);
    jest.mocked(getBalances).mockResolvedValue({ vp: 10, rad: 2, fag: 0, kc: 3 });
    let finishProgress!: (progress: { level: number; xp: number }) => void;
    jest.mocked(getProgress).mockImplementationOnce(() => new Promise((resolve) => { finishProgress = resolve; }));
    const parser = jest.requireMock("~/utils/valorant-api").parseShop as jest.Mock;
    parser.mockResolvedValue(defaultUser.shops);
    const clock = jest.spyOn(Date, "now").mockReturnValue(1_000_000);
    try {
      const pending = buildAuthenticatedUserWithOutcomes("fixture-access", "ap", defaultUser);
      await new Promise<void>((done) => setImmediate(done));
      clock.mockReturnValue(1_010_000);
      finishProgress({ level: 4, xp: 5 });
      await pending;
      expect(parser).toHaveBeenCalledWith(shop, defaultUser.shops.bundles, 1_000_000);
    } finally { clock.mockRestore(); }
  });

  it.each(["shop", "balances", "progress"] as const)("preserves cached %s and reports its failed refresh independently", async (failed) => {
    mockGetUserId.mockReturnValue("account-a");
    mockGetEntitlementsToken.mockResolvedValue("entitlements");
    jest.mocked(getUsername).mockResolvedValue({ GameName: "Player", TagLine: "TAG" });
    jest.mocked(getShop).mockResolvedValue({} as StorefrontResponse);
    jest.mocked(getBalances).mockResolvedValue({ vp: 10, rad: 2, fag: 0, kc: 3 });
    jest.mocked(getProgress).mockResolvedValue({ level: 4, xp: 5 });
    const parser = jest.requireMock("~/utils/valorant-api").parseShop as jest.Mock;
    parser.mockResolvedValue(defaultUser.shops);
    const source = failed === "shop" ? getShop : failed === "balances" ? getBalances : getProgress;
    jest.mocked(source).mockRejectedValueOnce(new Error("temporary network error"));
    const seed = { ...defaultUser, id: "account-a", region: "ap", balances: { ...defaultUser.balances, vp: 200 } };
    const result = await buildAuthenticatedUserWithOutcomes("fixture-access", "ap", seed);
    expect(result.refreshed).toEqual({ shop: failed !== "shop", balances: failed !== "balances", progress: failed !== "progress" });
    if (failed === "shop") expect(result.user.shops).toBe(seed.shops);
    if (failed === "balances") expect(result.user.balances).toBe(seed.balances);
    if (failed === "progress") expect(result.user.progress).toBe(seed.progress);
  });
});
