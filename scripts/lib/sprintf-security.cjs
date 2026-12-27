/* eslint-env node */
"use strict";
const { verifyPatchedAdvisory, verifyPatchedPackage } = require("./patched-dependency.cjs");
const spec = Object.freeze({
  name: "sprintf-js", version: "1.0.3", main: "src/sprintf.js",
  advisory: "GHSA-hp3w-g68c-fv3c", severity: "moderate",
  files: { "src/sprintf.js": "8cdb6cb94635182f966e211464971d105086563f4b2d21754321480b585bbaf3" },
});
module.exports = {
  verifySprintfAdvisory: advisory => verifyPatchedAdvisory(advisory, spec),
  verifySprintfPackage: root => verifyPatchedPackage(root, spec),
};
