import { resolveStartupRegion } from "~/utils/startup-region";
jest.mock("@react-native-async-storage/async-storage", () => ({ getItem: jest.fn(), setItem: jest.fn() }));

describe("startup region preference failures", () => {
  const storage = () => ({
    getItem: jest.fn<Promise<string | null>, [string]>(),
    setItem: jest.fn<Promise<void>, [string, string]>(),
  });

  it("uses the valid session region even when optional storage cannot be read or written", async () => {
    const preference = storage();
    preference.getItem.mockRejectedValue(new Error("unreadable"));
    preference.setItem.mockRejectedValue(new Error("unwritable"));
    await expect(resolveStartupRegion("AP", preference)).resolves.toEqual({ kind: "ready", region: "ap" });
    await Promise.resolve();
    expect(preference.getItem).not.toHaveBeenCalled();
    expect(preference.setItem).toHaveBeenCalledWith("region", "ap");
  });

  it("does not hold an authenticated startup behind an unresolved optional preference write", async () => {
    const preference = storage();
    preference.setItem.mockImplementation(() => new Promise(() => undefined));
    await expect(resolveStartupRegion("eu", preference)).resolves.toEqual({ kind: "ready", region: "eu" });
  });

  it("prefers live session identity to an older account's region preference", async () => {
    const preference = storage();
    preference.getItem.mockResolvedValue("eu");
    preference.setItem.mockResolvedValue(undefined);
    await expect(resolveStartupRegion("vn", preference)).resolves.toEqual({ kind: "ready", region: "ap" });
    expect(preference.getItem).not.toHaveBeenCalled();
  });

  it("reports a retryable read failure without inventing a first-run setup result, then really reads again", async () => {
    const preference = storage();
    preference.getItem.mockRejectedValueOnce(new Error("temporary storage failure")).mockResolvedValueOnce("kr");
    await expect(resolveStartupRegion("", preference)).resolves.toEqual({ kind: "unavailable" });
    expect(preference.setItem).not.toHaveBeenCalled();
    await expect(resolveStartupRegion("", preference)).resolves.toEqual({ kind: "ready", region: "kr" });
    expect(preference.getItem).toHaveBeenCalledTimes(2);
  });

  it("allows first-run setup only after storage successfully reports no region", async () => {
    const preference = storage();
    preference.getItem.mockResolvedValue(null);
    await expect(resolveStartupRegion("", preference)).resolves.toEqual({ kind: "ready", region: "" });
    expect(preference.setItem).not.toHaveBeenCalled();
  });

  it("does not send invalid saved shards to Riot endpoints", async () => {
    const preference = storage();
    preference.getItem.mockResolvedValue("unsupported");
    await expect(resolveStartupRegion("unsupported", preference)).resolves.toEqual({ kind: "ready", region: "" });
  });
});
