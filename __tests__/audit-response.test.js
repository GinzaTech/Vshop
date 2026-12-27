/* eslint-env jest, node */
const { parseAuditResponse } = require("../scripts/lib/audit-response.cjs");
const report = {
  advisories: {},
  metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0 } },
};
const result = { status: 0, stdout: JSON.stringify(report), signal: null };

describe("audit report boundary", () => {
  test("accepts an explicit zero-advisory registry report", () => {
    expect(parseAuditResponse(result)).toEqual(report);
  });
  test("keeps vulnerability exit status one valid for policy evaluation", () => {
    const vulnerable = { ...report, advisories: { id: { module_name: "test", severity: "high" } } };
    expect(parseAuditResponse({ ...result, status: 1, stdout: JSON.stringify(vulnerable) })).toEqual(vulnerable);
  });
  test.each([
    { stdout: "" }, { stdout: "not json" }, { stdout: "null" }, { stdout: "[]" },
    { stdout: JSON.stringify({ error: { code: "REGISTRY_UNAVAILABLE" } }) },
    { stdout: JSON.stringify({ advisories: [] }) },
    { stdout: JSON.stringify({ ...report, metadata: null }) },
    { stdout: JSON.stringify({ ...report, advisories: { id: { module_name: "test", severity: "unknown" } } }) },
    { status: 2 }, { status: null }, { signal: "SIGTERM" }, { error: new Error("spawn failed") },
  ])("fails closed on process/schema failure %#", (change) => {
    expect(() => parseAuditResponse({ ...result, ...change })).toThrow("valid vulnerability report");
  });
});
