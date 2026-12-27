const mockGet = jest.fn();
let mockLanguage = "en-US";
let mockRevision = 1;
jest.mock("~/services/valorant/public-api", () => ({
  getValorantApiData: (...args: unknown[]) => mockGet(...args),
  getValorantApiDataOrNull: jest.fn(),
}));
jest.mock("~/utils/localization", () => ({ getVAPILang: () => mockLanguage }));
jest.mock("expo-file-system/legacy", () => ({ cacheDirectory: null }));
jest.mock("~/utils/network", () => ({
  getNetworkProfile: async () => ({ requestConcurrency: 3 }),
  mapWithConcurrency: async (tasks: (() => Promise<unknown>)[], _limit: number, worker: (task: () => Promise<unknown>) => Promise<unknown>) => Promise.all(tasks.map(worker)),
}));

let catalogue: typeof import("~/utils/valorant-assets");
const flushRequests = () => new Promise<void>((resolve) => setImmediate(resolve));
beforeEach(() => {
  jest.resetModules(); mockLanguage = "en-US"; mockRevision = 1;
  mockGet.mockReset().mockImplementation(async (resource: string, params?: { language: string }) => resource === "version"
    ? { riotClientVersion: "test-version" }
    : [{ uuid: `${params?.language}:${resource}:${mockRevision}`, displayName: `Item ${mockRevision}`, levels: [], chromas: [] }]);
  catalogue = require("~/utils/valorant-assets");
});

it("force refreshes metadata even when a full same-version cache is present and publishes its revision", async () => {
  await catalogue.loadAssets();
  const notify = jest.fn();
  const unsubscribe = catalogue.subscribeMetadata(notify);
  const before = catalogue.getMetadataRevision();
  mockRevision = 2;
  await catalogue.loadAssets(true);
  expect(catalogue.getAssets().skins[0].uuid).toBe("en-US:weapons/skins:2");
  expect(catalogue.getMetadataRevision()).toBeGreaterThan(before);
  expect(notify).toHaveBeenCalled();
  unsubscribe();
});

it("deduplicates simultaneous force refreshes and retains a failed source while applying successful sources", async () => {
  await catalogue.loadAssets();
  mockRevision = 2;
  const implementation = mockGet.getMockImplementation()!;
  mockGet.mockClear().mockImplementation((resource: string, params?: { language: string }) => resource === "weapons/skins"
    ? Promise.reject(new Error("temporary skin outage")) : implementation(resource, params));
  await Promise.all([catalogue.loadAssets(true), catalogue.loadAssets(true)]);
  expect(mockGet.mock.calls.filter(([resource]) => resource === "weapons/skins")).toHaveLength(1);
  expect(catalogue.getAssets().skins[0].uuid).toBe("en-US:weapons/skins:1");
  expect(catalogue.getAssets().buddies[0].uuid).toBe("en-US:buddies:2");
});

it("allows a newer language to refresh while the old request is pending and rejects its obsolete result", async () => {
  let resolveOld!: (value: unknown[]) => void;
  const implementation = mockGet.getMockImplementation()!;
  mockGet.mockImplementation((resource: string, params?: { language: string }) => resource === "agents" && params?.language === "en-US"
    ? new Promise<unknown[]>((resolve) => { resolveOld = resolve; }) : implementation(resource, params));
  const old = catalogue.loadAgent(true);
  await flushRequests();
  mockLanguage = "vi-VN";
  await catalogue.loadAgent(true);
  expect(catalogue.getAgent().agents[0].uuid).toBe("vi-VN:agents:1");
  resolveOld([{ uuid: "obsolete-agent" }]);
  await old;
  expect(catalogue.getAgent().agents[0].uuid).toBe("vi-VN:agents:1");
});

it("retains the last agent list on a failed forced refresh", async () => {
  await catalogue.loadAgent();
  const before = catalogue.getAgent();
  mockGet.mockRejectedValue(new Error("offline"));
  await catalogue.loadAgent(true);
  expect(catalogue.getAgent()).toBe(before);
});

it("keeps cold bootstrap failure visible when one required metadata source fails", async () => {
  const implementation = mockGet.getMockImplementation()!;
  mockGet.mockImplementation((resource: string, params?: { language: string }) => resource === "maps"
    ? Promise.reject(new Error("maps unavailable")) : implementation(resource, params));
  await expect(catalogue.loadAssets()).rejects.toThrow("maps unavailable");
  expect(catalogue.getAssets().skins).toEqual([]);
});

it("does not replace cached agents with a malformed successful response", async () => {
  await catalogue.loadAgent();
  const before = catalogue.getAgent();
  mockGet.mockResolvedValue(null);
  await catalogue.loadAgent(true);
  expect(catalogue.getAgent()).toBe(before);
});

it("joins a current forced refresh from a non-force caller without retiring it", async () => {
  let resolveAgents!: (value: unknown[]) => void;
  const implementation = mockGet.getMockImplementation()!;
  mockGet.mockImplementation((resource: string, params?: { language: string }) => resource === "agents"
    ? new Promise<unknown[]>((resolve) => { resolveAgents = resolve; }) : implementation(resource, params));
  const force = catalogue.loadAgent(true);
  await flushRequests();
  const cached = catalogue.loadAgent();
  await flushRequests();
  expect(mockGet.mock.calls.filter(([resource]) => resource === "agents")).toHaveLength(1);
  resolveAgents([{ uuid: "latest-agent" }]);
  await Promise.all([force, cached]);
  expect(catalogue.getAgent().agents[0].uuid).toBe("latest-agent");
});

it("starts a new request when a language is revisited while its retired request is still pending", async () => {
  let resolveOld!: (value: unknown[]) => void;
  let englishRequests = 0;
  const implementation = mockGet.getMockImplementation()!;
  mockGet.mockImplementation((resource: string, params?: { language: string }) => resource === "agents" && params?.language === "en-US" && englishRequests++ === 0
    ? new Promise<unknown[]>((resolve) => { resolveOld = resolve; }) : implementation(resource, params));
  const old = catalogue.loadAgent(true);
  await flushRequests();
  mockLanguage = "vi-VN";
  await catalogue.loadAgent(true);
  mockLanguage = "en-US";
  const revisit = catalogue.loadAgent(true);
  await flushRequests();
  expect(mockGet.mock.calls.filter(([resource]) => resource === "agents")).toHaveLength(3);
  await revisit;
  resolveOld([{ uuid: "obsolete-agent" }]);
  await old;
  expect(catalogue.getAgent().agents[0].uuid).toBe("en-US:agents:1");
});
