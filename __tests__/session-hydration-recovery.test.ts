const mockGetItem = jest.fn();
const mockSetItem = jest.fn();
jest.mock("~/utils/storage", () => ({
  secureAppStorage: {
    getItem: (...args: unknown[]) => mockGetItem(...args),
    setItem: (...args: unknown[]) => mockSetItem(...args),
    removeItem: jest.fn(),
  },
}));
jest.mock("~/utils/valorant-api", () => ({
  defaultUser: jest.requireActual("~/utils/valorant-user").defaultUser,
}));

describe("session storage hydration recovery", () => {
  beforeEach(() => {
    mockGetItem.mockReset();
    mockSetItem.mockReset().mockResolvedValue(undefined);
  });

  it.each(["user", "accounts"] as const)("reports failed %s hydration without overwriting the unread session, then retries", async (resource) => {
    const failure = new Error("temporary storage unavailable");
    mockGetItem.mockRejectedValue(failure);
    let stores!: {
      user: typeof import("~/hooks/useUserStore").useUserStore;
      accounts: typeof import("~/hooks/useAccountStore").useAccountStore;
    };
    let recovery!: typeof import("~/hooks/useSessionHydrationStore").useSessionHydrationStore;
    jest.isolateModules(() => {
      stores = {
        user: require("~/hooks/useUserStore").useUserStore,
        accounts: require("~/hooks/useAccountStore").useAccountStore,
      };
      recovery = require("~/hooks/useSessionHydrationStore").useSessionHydrationStore;
    });
    await stores[resource].persist.rehydrate();
    expect(recovery.getState()[resource]).toBe("failed");
    expect(mockSetItem).not.toHaveBeenCalled();
    const raw = resource === "user"
      ? { state: { user: { ...stores.user.getState().user, id: "saved-player", accessToken: "fixture-saved-token" } }, version: 0 }
      : { state: { accounts: [], activeAccountId: "saved-player" }, version: 1 };
    mockGetItem.mockResolvedValue(JSON.stringify(raw));
    await stores[resource].persist.rehydrate();
    expect(recovery.getState()[resource]).toBe("ready");
    expect(stores[resource].getState().hydrated).toBe(true);
    if (resource === "user") expect(stores.user.getState().user.accessToken).toBe("fixture-saved-token");
    else expect(stores.accounts.getState().activeAccountId).toBe("saved-player");
  });

  it("keeps malformed persisted JSON for an explicit retry instead of silently erasing it", async () => {
    mockGetItem.mockResolvedValue("{broken-json");
    let user!: typeof import("~/hooks/useUserStore").useUserStore;
    let recovery!: typeof import("~/hooks/useSessionHydrationStore").useSessionHydrationStore;
    jest.isolateModules(() => {
      user = require("~/hooks/useUserStore").useUserStore;
      recovery = require("~/hooks/useSessionHydrationStore").useSessionHydrationStore;
    });
    await user.persist.rehydrate();
    expect(recovery.getState().user).toBe("failed");
    expect(mockSetItem).not.toHaveBeenCalled();
  });

  it("retries only failed storage reads and leaves a healthy saved account snapshot intact", async () => {
    mockGetItem.mockImplementation(async (key: string) => {
      if (key === "user-session") throw new Error("temporary unavailable");
      return JSON.stringify({ state: { accounts: [], activeAccountId: "kept-account" }, version: 1 });
    });
    let user!: typeof import("~/hooks/useUserStore").useUserStore;
    let accounts!: typeof import("~/hooks/useAccountStore").useAccountStore;
    let retry!: typeof import("~/utils/session-hydration").retryFailedSessionHydration;
    jest.isolateModules(() => {
      user = require("~/hooks/useUserStore").useUserStore;
      accounts = require("~/hooks/useAccountStore").useAccountStore;
      retry = require("~/utils/session-hydration").retryFailedSessionHydration;
    });
    await Promise.all([user.persist.rehydrate(), accounts.persist.rehydrate()]);
    mockGetItem.mockClear().mockResolvedValue(null);
    const first = retry();
    const duplicate = retry();
    expect(duplicate).toBe(first);
    await first;
    expect(mockGetItem).toHaveBeenCalledTimes(1);
    expect(mockGetItem).toHaveBeenCalledWith("user-session");
    expect(user.getState().hydrated).toBe(true);
    expect(accounts.getState().activeAccountId).toBe("kept-account");
  });
});
