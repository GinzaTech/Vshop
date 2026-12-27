/* eslint-env jest, node */
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { createThemeDemoServer, parsePort } = require("../scripts/start-theme-demo.cjs");

describe("Signal demo server boundary", () => {
  let root;
  let server;
  let port;
  const request = (url, method = "GET") => new Promise((resolve, reject) => {
    const req = http.request({ hostname: "127.0.0.1", port, path: url, method }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "vshop-signal-server-test-"));
    const demo = path.join(root, "web-demo", "signal");
    await fs.mkdir(path.join(demo, "assets", "fonts"), { recursive: true });
    await fs.mkdir(path.join(root, "constants"));
    await Promise.all([
      fs.writeFile(path.join(demo, "index.html"), "<!doctype html><title>Signal</title>"),
      fs.writeFile(path.join(demo, "style.css"), "body { color: black }"),
      fs.writeFile(path.join(demo, "model.ts"), 'import { SKINS } from "./catalog"; export const count: number = SKINS.length;'),
      fs.writeFile(path.join(demo, "catalog.ts"), "export const SKINS: readonly string[] = [];"),
      fs.writeFile(path.join(demo, "main.ts"), 'import { SIGNAL } from "../../constants/SignalTheme"; import { FAST } from "../../constants/MotionDurations"; export const ink = SIGNAL.ink; export const speed = FAST;'),
      fs.writeFile(path.join(root, "constants", "SignalTheme.ts"), 'export const SIGNAL = { ink: "#090b0e" };'),
      fs.writeFile(path.join(root, "constants", "MotionDurations.ts"), "export const FAST = 180;"),
      fs.writeFile(path.join(demo, "assets", "skin.png"), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      ...["archivo-display-900.ttf", "plex-regular.ttf", "plex-medium.ttf", "cormorant-italic.ttf", "private.ttf"].map((file) => fs.writeFile(path.join(demo, "assets", "fonts", file), "local-font")),
      fs.writeFile(path.join(demo, "assets", "unlisted.woff2"), "not-public"),
      fs.writeFile(path.join(root, "package.json"), '{"private":"do-not-expose"}'),
    ]);
    server = createThemeDemoServer({ projectRoot: root });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    port = server.address().port;
  });
  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (root) await fs.rm(root, { recursive: true, force: true });
  });

  test("serves exact public documents and ES2022 modules with browser-resolvable imports", async () => {
    expect((await request("/")).body.toString()).toContain("<title>Signal</title>");
    expect((await request("/style.css")).headers["content-type"]).toContain("text/css");
    const model = await request("/model.js?refresh=1");
    expect(model.status).toBe(200);
    expect(model.headers["content-type"]).toContain("javascript");
    expect(model.body.toString()).toContain('from "./catalog.js"');
    expect(model.body.toString()).not.toContain(": number");
    expect(model.headers["x-content-type-options"]).toBe("nosniff");
    expect((await request("/theme.js")).body.toString()).toContain("#090b0e");
    const main = (await request("/main.js")).body.toString();
    expect(main).toContain('from "./theme.js"');
    expect(main).toContain('from "./motion.js"');
    expect(main).not.toContain("../../constants/");
  });

  test.each(["archivo-display-900.ttf", "plex-regular.ttf", "plex-medium.ttf", "cormorant-italic.ttf"])("serves only reviewed nested font %s as TTF", async (file) => {
    const font = await request(`/assets/fonts/${file}`);
    expect(font.status).toBe(200);
    expect(font.headers["content-type"]).toBe("font/ttf");
    expect(font.body.toString()).toBe("local-font");
  });

  test("supports HEAD and correct local artwork MIME without returning the body", async () => {
    const image = await request("/assets/skin.png");
    expect(image.status).toBe(200);
    expect(image.headers["content-type"]).toBe("image/png");
    expect(image.body.byteLength).toBe(8);
    const head = await request("/assets/skin.png", "HEAD");
    expect(head.status).toBe(200);
    expect(head.headers["content-length"]).toBe("8");
    expect(head.body.byteLength).toBe(0);
  });

  test.each(["/package.json", "/.env", "/model.ts", "/assets/PROVENANCE.md", "/assets/fonts/PROVENANCE.md", "/assets/fonts/private.ttf", "/assets/unlisted.woff2", "/assets/fonts/../skin.png", "/assets/../model.js", "/assets/%2e%2e/package.json", "/assets/..%5c..%5cpackage.json", "/assets/%", "/constants/SignalTheme.ts"])("never exposes unlisted source or traversal path %s", async (url) => {
    const response = await request(url);
    expect(response.status).toBe(404);
    expect(response.body.toString()).not.toContain("do-not-expose");
  });

  test("rejects mutation methods", async () => {
    const response = await request("/model.js", "POST");
    expect(response.status).toBe(405);
    expect(response.headers.allow).toBe("GET, HEAD");
  });
});

describe("Signal demo port configuration", () => {
  test("defaults to4173 and accepts an explicit valid port", () => {
    expect(parsePort()).toBe(4173);
    expect(parsePort("4299")).toBe(4299);
  });
  test.each(["", "0", "65536", "-1", "4.5", "4173;echo", " 4173", "NaN"])("rejects invalid PORT %s", (value) => {
    expect(() => parsePort(value)).toThrow("PORT must be an integer from1 to65535");
  });
});
