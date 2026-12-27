/* eslint-env jest, node */
const { sprintf, vsprintf } = require("sprintf-js");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { verifySprintfAdvisory, verifySprintfPackage } = require("../scripts/lib/sprintf-security.cjs");

describe("sprintf precision bounds", () => {
  test.each(["e", "f", "g"])("bounds untrusted %s precision without aborting the caller", (type) => {
    expect(() => sprintf(`%.999999${type}`, 1.5)).not.toThrow();
    expect(sprintf(`%.999999${type}`, 1.5)).toBe(sprintf(`%.100${type}`, 1.5));
    expect(sprintf(`%.${"9".repeat(400)}${type}`, 1.5).length).toBeLessThanOrEqual(110);
  });
  test("keeps precision zero valid for g and preserves ordinary CLI formats", () => {
    expect(() => sprintf("%.0g", 1.5)).not.toThrow();
    expect(sprintf("%.0g", 1.5)).toBe(sprintf("%.1g", 1.5));
    expect(sprintf("%s: %04d %.2f %.3g", "row", 7, 1.234, 12.34)).toBe("row: 0007 1.23 12.3");
    expect(vsprintf("%(name)s", [{ name: "tool" }])).toBe("tool");
  });
});

describe("verified sprintf mitigation", () => {
  const advisory = {
    github_advisory_id: "GHSA-hp3w-g68c-fv3c", module_name: "sprintf-js", severity: "moderate",
    findings: [{ version: "1.0.3", paths: [".>sprintf-js"] }],
  };
  test("accepts only the reviewed installed patch", () => {
    expect(verifySprintfAdvisory(advisory)).toBe(true);
  });
  test("rejects altered bytes even when the version is unchanged", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "vshop-sprintf-test-"));
    try {
      fs.cpSync(path.dirname(require.resolve("sprintf-js/package.json")), root, { recursive: true });
      expect(verifySprintfPackage(root)).toBe(true);
      fs.appendFileSync(path.join(root, "src/sprintf.js"), "\n// changed\n");
      expect(verifySprintfPackage(root)).toBe(false);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
  });
  test.each([
    { github_advisory_id: "different" }, { severity: "critical" }, { module_name: "other" },
    { findings: [] }, { findings: [{ version: "1.1.3", paths: [".>sprintf-js"] }] },
    { findings: [{ version: "1.0.3", paths: [".>../sprintf-js"] }] },
    { findings: [{ version: "1.0.3", paths: [".>missing-package>sprintf-js"] }] },
  ])("rejects unverified advisory %#", (change) => {
    expect(verifySprintfAdvisory({ ...advisory, ...change })).toBe(false);
  });
});
