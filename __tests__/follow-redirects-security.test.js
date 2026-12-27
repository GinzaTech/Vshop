/* eslint-env jest, node */
const http = require("node:http");
const { http: redirectingHttp } = require("follow-redirects");

describe("redirect credential boundaries", () => {
  let origin;
  let destination;
  let originUrl;
  const listen = (server) => new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const close = async (server) => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  };
  const readRedirectedHeaders = (options) => new Promise((resolve, reject) => {
    const request = redirectingHttp.get(originUrl, options, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
        catch (error) { reject(error); }
      });
    });
    request.on("error", reject);
    request.setTimeout(2_000, () => request.destroy(new Error("Local redirect test timed out")));
  });

  beforeAll(async () => {
    destination = http.createServer((request, response) => {
      response.writeHead(200, { "Content-Type": "application/json", "Connection": "close" });
      response.end(JSON.stringify(request.headers));
    });
    await listen(destination);
    origin = http.createServer((_request, response) => {
      response.writeHead(307, { Location: `http://127.0.0.1:${destination.address().port}/target`, Connection: "close" });
      response.end();
    });
    await listen(origin);
    originUrl = `http://127.0.0.1:${origin.address().port}/redirect`;
  });
  afterAll(async () => { await Promise.all([close(origin), close(destination)]); });

  test("strips array-form authorization, cookie and caller-declared credentials across origins", async () => {
    const headers = await readRedirectedHeaders({
      headers: ["Host", new URL(originUrl).host, "Authorization", "synthetic-bearer", "Cookie", "synthetic-session", "Proxy-Authorization", "synthetic-proxy", "X-Demo-Key", "synthetic-key", "X-Demo-Public", "keep"],
      sensitiveHeaders: ["X-Demo-Key"],
    });
    for (const name of ["authorization", "cookie", "proxy-authorization", "x-demo-key"]) expect(headers[name]).toBeUndefined();
    expect(headers["x-demo-public"]).toBe("keep");
  });

  test.each(["X-Api^Key", "X-Token|Secret"])("strips caller-declared credential header %s with regular-expression metacharacters", async (name) => {
    const headers = await readRedirectedHeaders({
      headers: { [name]: "synthetic-only", "X-Demo-Public": "keep" }, sensitiveHeaders: [name],
    });
    expect(headers[name.toLowerCase()]).toBeUndefined();
    expect(headers["x-demo-public"]).toBe("keep");
  });
});
