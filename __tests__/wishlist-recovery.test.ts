import { wishlistBgTask } from "~/utils/wishlist";
import { defaultUser } from "~/utils/valorant-user";

const mockGetShop = jest.fn();
const mockRenew = jest.fn();
const mockGetItem = jest.fn();
const mockSetItem = jest.fn();
const mockNotify = jest.fn();
const mockUserState = { user: defaultUser };
const mockHydration = { wishlist: true, user: true, accounts: true };
const mockRehydrate = jest.fn();
jest.mock("@react-native-async-storage/async-storage", () => ({ getItem: (...args: unknown[]) => mockGetItem(...args), setItem: (...args: unknown[]) => mockSetItem(...args) }));
jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5 }, setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: async () => undefined,
  scheduleNotificationAsync: (...args: unknown[]) => mockNotify(...args),
}));
jest.mock("~/hooks/useUserStore", () => ({ useUserStore: { getState: () => mockUserState, persist: { hasHydrated: () => mockHydration.user, rehydrate: () => mockRehydrate("user") } } }));
jest.mock("~/hooks/useAccountStore", () => ({ useAccountStore: { persist: { hasHydrated: () => mockHydration.accounts, rehydrate: () => mockRehydrate("accounts") } } }));
jest.mock("~/hooks/useWishlistStore", () => ({ useWishlistStore: { getState: () => ({ notificationEnabled: true, skinIds: [] }), persist: { hasHydrated: () => mockHydration.wishlist, rehydrate: () => mockRehydrate("wishlist") } } }));
jest.mock("~/services/accounts/session", () => ({ isSessionRecoveryPaused: () => false, renewSavedAccountSession: (...args: unknown[]) => mockRenew(...args) }));
jest.mock("~/utils/auth-session", () => ({ hasReusableAccessToken: () => true, shouldProactivelyRefreshToken: () => false }));
jest.mock("~/utils/valorant-api", () => ({ getShop: (...args: unknown[]) => mockGetShop(...args) }));
jest.mock("~/utils/localization", () => ({ __esModule: true, default: { t: (key: string) => key }, getVAPILang: () => "en-US" }));
jest.mock("~/utils/plausible", () => ({ capture: jest.fn() }));
jest.mock("~/utils/background-fetch", () => ({ __esModule: true, default: {} }));
jest.mock("~/services/valorant/public-api", () => ({ getPublicSkinLevel: jest.fn() }));

describe("background wishlist session recovery", () => {
  beforeEach(() => {
    mockGetShop.mockReset();
    Object.assign(mockHydration, { wishlist: true, user: true, accounts: true });
    mockRehydrate.mockReset().mockResolvedValue(undefined);
    mockUserState.user = { ...defaultUser, id: "a", region: "ap", accessToken: "live", entitlementsToken: "ent" };
    mockGetItem.mockResolvedValue("0");
    mockSetItem.mockResolvedValue(undefined);
    mockNotify.mockResolvedValue(undefined);
  });

  it.each(["wishlist", "user", "accounts"] as const)("does not check or renew when the %s hydration failed despite rehydrate resolving", async (resource) => {
    mockHydration[resource] = false;
    mockGetShop.mockResolvedValueOnce({ SkinsPanelLayout: { SingleItemOffers: [] } });
    const savedUser = mockUserState.user;
    await wishlistBgTask();
    expect(mockRehydrate).toHaveBeenCalledWith(resource);
    expect(mockGetShop).not.toHaveBeenCalled();
    expect(mockRenew).not.toHaveBeenCalled();
    expect(mockNotify).not.toHaveBeenCalled();
    expect(mockGetItem).not.toHaveBeenCalled();
    expect(mockSetItem).not.toHaveBeenCalled();
    expect(mockUserState.user).toBe(savedUser);
  });

  it("continues once a pending account hydration actually succeeds", async () => {
    mockHydration.accounts = false;
    mockRehydrate.mockImplementation(async () => { mockHydration.accounts = true; });
    mockGetShop.mockResolvedValueOnce({ SkinsPanelLayout: { SingleItemOffers: [] } });
    await wishlistBgTask();
    expect(mockGetShop).toHaveBeenCalledTimes(1);
    expect(mockSetItem).toHaveBeenCalledWith("lastWishlistCheck:ap|a", expect.any(String));
  });

  it("retries failed daily checks and reuses valid credentials without cookie renewal", async () => {
    mockGetShop.mockRejectedValueOnce({ code: "ERR_NETWORK" });
    await wishlistBgTask();
    expect(mockSetItem).not.toHaveBeenCalled();
    expect(mockNotify).not.toHaveBeenCalled();
    mockGetShop.mockResolvedValueOnce({ SkinsPanelLayout: { SingleItemOffers: [] } });
    await wishlistBgTask();
    expect(mockSetItem).toHaveBeenCalledWith("lastWishlistCheck:ap|a", expect.any(String));
    expect(mockRenew).not.toHaveBeenCalled();
    expect(mockGetShop).toHaveBeenCalledTimes(2);
  });

  it("does not notify or mark success for an account changed during the request", async () => {
    mockGetShop.mockImplementationOnce(async () => {
      mockUserState.user = { ...mockUserState.user, id: "b" };
      return { SkinsPanelLayout: { SingleItemOffers: [] } };
    });
    await wishlistBgTask();
    expect(mockSetItem).not.toHaveBeenCalled();
    expect(mockNotify).not.toHaveBeenCalled();
  });
});
