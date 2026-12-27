/* eslint-env node */
"use strict";
const record = value => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const severities = ["info", "low", "moderate", "high", "critical"];

/** Registry/process errors must never masquerade as a clean dependency report. */
function parseAuditResponse(result) {
  const invalid = () => { throw new Error("pnpm audit did not return a valid vulnerability report."); };
  if (result.error || result.signal || ![0, 1].includes(result.status)) return invalid();
  let audit;
  try { audit = JSON.parse(result.stdout); } catch { return invalid(); }
  if (!record(audit) || !record(audit.advisories) || !record(audit.metadata) ||
      !record(audit.metadata.vulnerabilities)) return invalid();
  if (severities.some(key => !Number.isSafeInteger(audit.metadata.vulnerabilities[key]) || audit.metadata.vulnerabilities[key] < 0) ||
      Object.values(audit.advisories).some(advisory => !record(advisory) ||
        typeof advisory.module_name !== "string" || !severities.includes(advisory.severity))) return invalid();
  return audit;
}
module.exports = { parseAuditResponse };
