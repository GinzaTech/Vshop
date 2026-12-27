import { spawnSync } from "node:child_process";
import { verifyBracesAdvisory } from "./lib/braces-security.cjs";
import { verifySprintfAdvisory } from "./lib/sprintf-security.cjs";
import { parseAuditResponse } from "./lib/audit-response.cjs";

const pnpmEntrypoint = process.env.npm_execpath;
const command = pnpmEntrypoint ? process.execPath : "pnpm";
const args = pnpmEntrypoint
  ? [pnpmEntrypoint, "audit", "--prod", "--json"]
  : ["audit", "--prod", "--json"];
const result = spawnSync(command, args, {
  encoding: "utf8",
  shell: false,
});
let audit;
try {
  audit = parseAuditResponse(result);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const advisories = Object.entries(audit.advisories);
// No upstream fix exists for this advisory. Accept only verified patched copies
// along every dependency path reported by the registry; never ignore the version.
const bracesMitigated = advisories.some(([id, advisory]) =>
  id === "1240992" && verifyBracesAdvisory(advisory));
const sprintfMitigated = advisories.some(([id, advisory]) =>
  id === "1241202" && verifySprintfAdvisory(advisory));
const unexpected = advisories.filter(([id, advisory]) => {
  if (advisory.severity === "critical") return true;
  if (advisory.severity === "high" || advisory.severity === "moderate") {
    if (id === "1240992" && bracesMitigated) return false;
    if (id === "1241202" && sprintfMitigated) return false;
    return true;
  }
  return false;
});

for (const [id, advisory] of advisories) {
  const rationale = id === "1240992" && bracesMitigated
    ? "verified bounded-recursion patch on every reported dependency path"
    : id === "1241202" && sprintfMitigated
      ? "verified bounded-precision patch on every reported dependency path"
      : "unmitigated";
  console.log(`${advisory.severity} ${id} ${advisory.module_name}: ${rationale}`);
}

if (unexpected.length > 0) {
  console.error(`Unexpected production advisories: ${unexpected.map(([id]) => id).join(", ")}`);
  process.exit(1);
}

console.log(`Production audit policy passed with ${advisories.length} documented transitive advisories.`);
