import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { useBundleOwnership } from "~/hooks/useBundleOwnership";
import { clearRiotLoadoutCache, ownedItems } from "~/services/riot/loadout-api";
import { invalidateSessionOperations } from "~/utils/session-operations";
import { defaultUser } from "~/utils/valorant-user";
import { VItemTypes } from "~/utils/misc";

const mockRequest = jest.fn();
const mockUserState = { user: { ...defaultUser, id: "account-a", region: "ap", accessToken: "test-access", entitlementsToken: "test-ent" } };
jest.mock("~/services/riot/client", () => ({ riotApiClient: { request: (...args: unknown[]) => mockRequest(...args) } }));
jest.mock("~/services/riot/request-context", () => ({ extraHeaders: () => ({}), getPlayerResourceKey: (region: string, id: string) => `${region}|${id}` }));
jest.mock("~/utils/valorant-api", () => ({ ownedItems: (...args: Parameters<typeof ownedItems>) =>
  jest.requireActual<typeof import("~/services/riot/loadout-api")>("~/services/riot/loadout-api").ownedItems(...args) }));
jest.mock("~/hooks/useUserStore", () => ({ useUserStore: Object.assign(
  (select: (state: typeof mockUserState) => unknown) => select(mockUserState), { getState: () => mockUserState },
) }));
jest.mock("~/hooks/useProfileCacheStore", () => ({ useProfileCacheStore: { getState: () => ({ cacheByAuth: {} }) } }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
const response = (id = "owned") => ({ status: 200, data: { Entitlements: [{ ItemID: id }] } });
type Ownership = ReturnType<typeof useBundleOwnership>;
const results = new Map<string, Ownership>();
function Probe({ name, scope }: { name: string; scope?: "all" | "skins" }) {
  const result = useBundleOwnership(scope);
  React.useEffect(() => { results.set(name, result); });
  return null;
}
function Consumers({ bundle = false }: { bundle?: boolean }) {
  return <><Probe name="store" scope="skins" /><Probe name="night" scope="skins" />
    {bundle ? <Probe name="bundle" /> : null}</>;
}
const read = (type = VItemTypes.SkinLevel, access = "test-access", ent = "test-ent", id = "account-a", region = "ap") =>
  ownedItems(access, ent, region, id, type);

describe("shared in-flight ownership reads", () => {
  let renderer: TestRenderer.ReactTestRenderer | undefined;
  let errorLog: jest.SpyInstance;
  beforeEach(() => {
    clearRiotLoadoutCache();
    mockRequest.mockReset();
    results.clear();
    mockUserState.user = { ...defaultUser, id: "account-a", region: "ap", accessToken: "test-access", entitlementsToken: "test-ent" };
    errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => { act(() => renderer?.unmount()); renderer = undefined; clearRiotLoadoutCache(); errorLog.mockRestore(); });

  it.each([false, true])("shares overlapping skin categories across mounted consumers (bundle=%s)", async (bundle) => {
    const pending = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(pending.promise);
    await act(async () => { renderer = TestRenderer.create(<Consumers bundle={bundle} />); });
    expect(mockRequest).toHaveBeenCalledTimes(bundle ? 7 : 2);
    await act(async () => { pending.resolve(response()); });
    const refresh = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(refresh.promise);
    let reloads!: Promise<void[]>;
    act(() => { reloads = Promise.all([...results.values()].map((value) => value.reload())); });
    expect(mockRequest).toHaveBeenCalledTimes(bundle ? 14 : 4);
    await act(async () => { refresh.resolve(response("fresh")); await reloads; });
  });

  it.each(["access", "entitlements", "generation", "clear"])("does not join or accept a retired %s request", async (change) => {
    const pending = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(pending.promise);
    const old = read();
    const rejected = expect(old).rejects.toMatchObject({ code: "SESSION_CHANGED" });
    if (change === "generation") invalidateSessionOperations();
    if (change === "clear") clearRiotLoadoutCache();
    const fresh = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(fresh.promise);
    const access = change === "access" ? "renewed-access" : "test-access";
    const ent = change === "entitlements" ? "renewed-ent" : "test-ent";
    const current = read(VItemTypes.SkinLevel, access, ent);
    pending.resolve(response("stale"));
    await rejected;
    const joined = read(VItemTypes.SkinLevel, access, ent);
    fresh.resolve(response("current"));
    expect(await current).toEqual(response("current").data);
    expect(await joined).toEqual(response("current").data);
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });

  it.each(["accessToken", "entitlementsToken"] as const)("keeps shared consumers free of stale evidence after %s rotation", async (token) => {
    const previous = deferred<ReturnType<typeof response>>();
    const fresh = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(previous.promise);
    await act(async () => { renderer = TestRenderer.create(<Consumers />); });
    expect(mockRequest).toHaveBeenCalledTimes(2);
    mockUserState.user = { ...mockUserState.user, [token]: "renewed-test-credential" };
    mockRequest.mockReturnValue(fresh.promise);
    await act(async () => { renderer!.update(<Consumers />); });
    expect(mockRequest).toHaveBeenCalledTimes(4);
    await act(async () => { fresh.resolve(response("current")); previous.resolve(response("stale")); });
    const skin = (id: string): SkinShopItem => ({ uuid: id, displayName: "Skin", themeUuid: "", assetPath: "",
      levels: [{ uuid: id, displayName: "Level 1", assetPath: "" }], chromas: [], price: 1000 });
    for (const ownership of results.values()) {
      expect(ownership.isOwned(skin("current"))).toBe(true);
      expect(ownership.isOwned(skin("stale"))).toBe(false);
    }
    expect(errorLog).not.toHaveBeenCalled();
  });

  it("isolates account, region and item-type reads", async () => {
    const pending = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(pending.promise);
    const requests = [read(), read(), read(VItemTypes.SkinChroma),
      read(VItemTypes.SkinLevel, "test-access", "test-ent", "account-b"),
      read(VItemTypes.SkinLevel, "test-access", "test-ent", "account-a", "eu")];
    pending.resolve(response());
    await Promise.all(requests);
    expect(mockRequest).toHaveBeenCalledTimes(4);
  });

  it.each(["http", "network"])("removes shared failed %s reads so retry reaches the server", async (failure) => {
    const pending = deferred<ReturnType<typeof response>>();
    mockRequest.mockReturnValue(pending.promise);
    const reads = [read(), read()];
    const settled = Promise.allSettled(reads);
    if (failure === "http") pending.resolve({ status: 503, data: response().data });
    else pending.reject(new Error("offline"));
    expect((await settled).map((result) => result.status)).toEqual(["rejected", "rejected"]);
    expect(mockRequest).toHaveBeenCalledTimes(1);
    mockRequest.mockResolvedValue(response("retried"));
    expect(await read()).toEqual(response("retried").data);
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });

  it("does not retain settled inventory as a cache", async () => {
    mockRequest.mockResolvedValueOnce(response("first")).mockResolvedValueOnce(response("second"));
    expect(await read()).toEqual(response("first").data);
    expect(await read()).toEqual(response("second").data);
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });
});
