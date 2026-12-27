import { checkForAppUpdate } from "~/utils/app-update";
import { publicHttpClient } from "~/services/http/clients";
import * as Updates from "expo-updates";
const originalDev = __DEV__;
const mockCheck = jest.fn<Promise<{ isAvailable: boolean; manifest?: { id: string } }>, []>();

jest.mock("~/services/http/clients", () => ({ publicHttpClient: { request: jest.fn() } }));
jest.mock("expo-application", () => ({ nativeApplicationVersion: "4.2.1" }));
jest.mock("expo-constants", () => ({ expoConfig: { version: "4.2.1" } }));
jest.mock("~/utils/runtime", () => ({ isExpoGo: false }));
jest.mock("expo-updates", () => ({ isEnabled: true, channel: "production", checkForUpdateAsync: () => mockCheck() }));

describe("app update source availability", () => {
  beforeEach(() => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    Object.defineProperty(globalThis, "__DEV__", { value: false, writable: true, configurable: true });
    jest.mocked(publicHttpClient.request).mockRejectedValue(new Error("offline"));
    mockCheck.mockResolvedValue({ isAvailable: false });
  });
  afterEach(() => {
    Object.defineProperty(globalThis, "__DEV__", { value: originalDev, writable: true, configurable: true });
    jest.restoreAllMocks();
  });

  it("reports an error when the native release source fails even if no compatible OTA exists", async () => {
    await expect(checkForAppUpdate()).resolves.toMatchObject({ kind: "error" });
  });

  it("reports an error when neither OTA nor release metadata can be checked", async () => {
    jest.replaceProperty(Updates, "isEnabled", false);
    await expect(checkForAppUpdate()).resolves.toMatchObject({ kind: "error" });
  });

  it("still offers an available OTA when native metadata is temporarily unavailable", async () => {
    mockCheck.mockResolvedValue({ isAvailable: true, manifest: { id: "synthetic-update" } });
    await expect(checkForAppUpdate()).resolves.toMatchObject({ kind: "ota-available" });
  });

  it.each([["4.2.1", "up-to-date"], ["4.2.2", "native-update"]])("uses successful native metadata %s", async (version, kind) => {
    jest.mocked(publicHttpClient.request).mockResolvedValue({ data: { tag_name: `v${version}` } });
    await expect(checkForAppUpdate()).resolves.toMatchObject({ kind, latestVersion: version });
  });
});
