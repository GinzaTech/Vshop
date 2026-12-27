/* eslint-env node */
"use strict";
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const path = require("node:path");

function verifyPatchedPackage(root, spec) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    return pkg.name === spec.name && pkg.version === spec.version &&
      (!spec.main || pkg.main === spec.main) &&
      Object.entries(spec.files).every(([file, expected]) =>
        createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex") === expected);
  } catch { return false; }
}

/** Verify every reported path, rather than trusting only the hoisted copy. */
function verifyPatchedAdvisory(advisory, spec) {
  if (advisory?.github_advisory_id !== spec.advisory || advisory.module_name !== spec.name ||
      advisory.severity !== spec.severity || !Array.isArray(advisory.findings) || !advisory.findings.length) return false;
  try {
    const checked = new Map();
    return advisory.findings.every(finding => finding.version === spec.version &&
      Array.isArray(finding.paths) && finding.paths.length > 0 && finding.paths.every(dependencyPath => {
        const packages = dependencyPath.split(">");
        if (packages.shift() !== "." || packages.at(-1) !== spec.name ||
            packages.some(name => !/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name))) return false;
        let loader = createRequire(path.resolve(__dirname, "../../package.json"));
        let entry;
        for (const name of packages) {
          try { entry = loader.resolve(`${name}/package.json`); }
          catch { entry = loader.resolve(name); }
          loader = createRequire(entry);
        }
        const root = path.dirname(entry);
        if (!checked.has(root)) checked.set(root, verifyPatchedPackage(root, spec));
        return checked.get(root);
      }));
  } catch { return false; }
}
module.exports = { verifyPatchedAdvisory, verifyPatchedPackage };
