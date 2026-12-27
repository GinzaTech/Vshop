/* eslint-env node */
"use strict";

const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const ts = require("typescript");

const DEFAULT_PORT = 4173;
const MODULES = Object.freeze({
  "/main.js": "web-demo/signal/main.ts",
  "/ui.js": "web-demo/signal/ui.ts",
  "/model.js": "web-demo/signal/model.ts",
  "/catalog.js": "web-demo/signal/catalog.ts",
  "/theme.js": "constants/SignalTheme.ts",
  "/motion.js": "constants/MotionDurations.ts",
});
const ASSET_TYPES = Object.freeze({
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml",
});
const FONTS = new Set([
  "/assets/fonts/archivo-display-900.ttf", "/assets/fonts/plex-regular.ttf",
  "/assets/fonts/plex-medium.ttf", "/assets/fonts/cormorant-italic.ttf",
]);
const TOKEN_IMPORTS = new Map([
  ["../../constants/SignalTheme", "./theme.js"],
  ["../../constants/MotionDurations", "./motion.js"],
]);
const samePath = (left, right) => process.platform === "win32"
  ? path.resolve(left).toLowerCase() === path.resolve(right).toLowerCase()
  : path.resolve(left) === path.resolve(right);

function parsePort(value) {
  if (value === undefined) return DEFAULT_PORT;
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
    throw new Error("PORT must be an integer from1 to65535");
  }
  return Number(value);
}

/** Keep normal TypeScript/Jest imports while emitting resolvable browser ESM. */
function browserModuleImports(context) {
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const specifier = node.moduleSpecifier.text;
      const browserSpecifier = TOKEN_IMPORTS.get(specifier) ??
        (/^\.\/(main|ui|model|catalog|theme|motion)$/.test(specifier) ? `${specifier}.js` : null);
      if (browserSpecifier) {
        return context.factory.updateImportDeclaration(node, node.modifiers, node.importClause,
          context.factory.createStringLiteral(browserSpecifier), node.attributes);
      }
    }
    return ts.visitEachChild(node, visit, context);
  };
  return (source) => ts.visitNode(source, visit);
}

function parseRequestPath(value) {
  try {
    const decoded = decodeURIComponent((value || "/").split("?", 1)[0]);
    if (!decoded.startsWith("/") || decoded.includes("\\") || decoded.includes("\0") ||
        decoded.split("/").some((segment) => segment === "." || segment === "..")) return null;
    return decoded;
  } catch { return null; }
}

function createThemeDemoServer({ projectRoot = path.resolve(__dirname, "..") } = {}) {
  const demoRoot = path.join(projectRoot, "web-demo", "signal");
  const assetsRoot = path.join(demoRoot, "assets");
  return http.createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Content-Security-Policy", [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self'", "connect-src 'none'",
      "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'",
    ].join("; "));
    const finish = (status, body, type = "text/plain; charset=utf-8") => {
      const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body);
      response.writeHead(status, { "Content-Type": type, "Content-Length": bytes.length });
      response.end(request.method === "HEAD" ? undefined : bytes);
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD");
      finish(405, "Method not allowed.");
      return;
    }
    const route = parseRequestPath(request.url);
    if (!route) { finish(404, "Not found."); return; }
    const source = MODULES[route];
    const asset = /^\/assets\/([a-zA-Z0-9][a-zA-Z0-9._-]*)$/.exec(route)?.[1];
    const extension = asset ? path.extname(asset).toLowerCase() : "";
    let filename;
    let type;
    if (source) {
      filename = path.join(projectRoot, source);
      type = "text/javascript; charset=utf-8";
    } else if (route === "/" || route === "/index.html") {
      filename = path.join(demoRoot, "index.html"); type = "text/html; charset=utf-8";
    } else if (route === "/style.css") {
      filename = path.join(demoRoot, "style.css"); type = "text/css; charset=utf-8";
    } else if (FONTS.has(route)) {
      filename = path.join(demoRoot, route.slice(1)); type = "font/ttf";
    } else if (asset && ASSET_TYPES[extension]) {
      filename = path.join(assetsRoot, asset); type = ASSET_TYPES[extension];
    } else { finish(404, "Not found."); return; }
    try {
      // An allowed filename must not be a symlink that exposes another tree.
      const actual = await fs.realpath(filename);
      const realProject = await fs.realpath(projectRoot);
      const expected = path.join(realProject, path.relative(projectRoot, filename));
      if (!samePath(actual, expected)) {
        finish(404, "Not found."); return;
      }
      const bytes = await fs.readFile(actual);
      if (!source) { finish(200, bytes, type); return; }
      const result = ts.transpileModule(bytes.toString("utf8"), {
        fileName: path.basename(filename), reportDiagnostics: true,
        compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022, sourceMap: false },
        transformers: { before: [browserModuleImports] },
      });
      if (result.diagnostics?.some((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error)) {
        finish(500, "Demo module could not be compiled."); return;
      }
      finish(200, result.outputText, type);
    } catch (error) {
      finish(error.code === "ENOENT" || error.code === "ENOTDIR" ? 404 : 500, "Demo file unavailable.");
    }
  });
}

async function startThemeDemoServer({ env = process.env, projectRoot, processLike = process } = {}) {
  const port = parsePort(env.PORT);
  const server = createThemeDemoServer({ projectRoot });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => { server.off("error", reject); resolve(); });
  });
  const close = () => {
    server.close();
    server.closeIdleConnections?.();
  };
  processLike.once("SIGINT", close);
  processLike.once("SIGTERM", close);
  server.once("close", () => {
    processLike.off("SIGINT", close);
    processLike.off("SIGTERM", close);
  });
  return { server, close, url: `http://127.0.0.1:${port}` };
}

if (require.main === module) {
  startThemeDemoServer().then(({ url }) => {
    process.stdout.write(`VShop Signal demo: ${url}\n`);
  }).catch((error) => {
    process.stderr.write(`Unable to start the theme demo: ${error.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = { createThemeDemoServer, parsePort, startThemeDemoServer };
