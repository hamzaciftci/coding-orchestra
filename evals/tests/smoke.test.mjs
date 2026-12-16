import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../skills/deployment-readiness/scripts/smoke.mjs", import.meta.url));

// Exercise real process shutdown, including the Windows libuv exit code.
function run(...args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [script, ...args], { timeout: 15000, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ code: error ? error.code : 0, stdout, stderr });
    });
  });
}

test("smoke checks consecutive GETs, preserves redirects and exits cleanly", async (t) => {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push([req.method, req.url]);
    if (req.url === "/") res.writeHead(200, { "X-Content-Type-Options": "nosniff" }).end("OK");
    else if (req.url === "/redirect") res.writeHead(307, { Location: "/" }).end("Redirect");
    else if (req.url === "/empty") res.writeHead(204).end();
    else res.writeHead(404).end("Missing");
  });
  t.after(() => server.close());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;

  const good = await run(base, "/", "/redirect=307", "/missing=404", "/empty", "--json");
  assert.equal(good.code, 0, good.stderr);
  assert.equal(good.stderr, "");
  const report = JSON.parse(good.stdout);
  assert.deepEqual(report.results.map((r) => r.status), [200, 307, 404, 204]);
  assert.equal(report.results[1].location, "/");
  assert.equal(report.securityHeaders["x-content-type-options"], true);
  assert.equal(report.failed, 0);
  assert.deepEqual(requests, ["/", "/redirect", "/missing", "/empty"].map((path) => ["GET", path]));

  const bad = await run(base, "/missing", "/empty");
  assert.equal(bad.code, 1, bad.stderr);
  assert.equal(bad.stderr, "");
  assert.match(bad.stdout, /1 of 2 checks failed/);
});

test("smoke rejects invalid CLI input with exit code 2", async () => {
  const missing = await run();
  assert.equal(missing.code, 2);
  assert.match(missing.stderr, /usage:/);
  const rewritten = await run("http://127.0.0.1", "C:/Program Files/Git/login");
  assert.equal(rewritten.code, 2);
  assert.match(rewritten.stderr, /Git Bash/);
});

test("smoke combines JSON checks with paths, redacts bodies and refuses other origins", async t => {
  const dir = mkdtempSync(join(tmpdir(), "smoke-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "checks.json");
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(req.url);
    if (req.url === "/redirect") return res.writeHead(307, { Location: "https://other.invalid/?key=hidden-value" }).end();
    if (req.url === "/login") return res.writeHead(200, { "Content-Type": "text/html" }).end("hidden-value");
    res.setHeader("Content-Type", "Application/JSON; charset=utf-8");
    if (req.url === "/invalid") return res.end("{hidden-value");
    if (req.url === "/large") return res.end(" ".repeat(1024 * 1024 + 1));
    res.end(JSON.stringify({ ok: true, db: { status: "up" }, version: null, private: "hidden-value" }));
  });
  t.after(() => server.close());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  const check = { path: "/health", status: 200, contentType: "application/json", required: ["version"], json: { ok: true, "db.status": "up" } };
  async function plan(checks, ...paths) {
    writeFileSync(file, JSON.stringify({ checks }));
    const result = await run(base + "/prefix?key=hidden-value", ...paths, "--config", file, "--json");
    assert.doesNotMatch(result.stdout + result.stderr, /hidden-value/);
    return result;
  }
  const good = await plan([check], "/plain?key=hidden-value");
  assert.equal(good.code, 0, good.stderr);
  assert.equal(JSON.parse(good.stdout).base, base);
  assert.equal(JSON.parse(good.stdout).results[0].path, "/plain");
  assert.deepEqual(requests, ["/plain?key=hidden-value", "/health"]);
  const text = await run(base + "?key=hidden-value", "/plain?key=hidden-value");
  assert.equal(text.code, 0);
  assert.doesNotMatch(text.stdout + text.stderr, /hidden-value/);

  const bad = await plan([
    { ...check, path: "/login" }, { ...check, json: { ok: "true" } }, { ...check, required: ["toString"] },
    { ...check, path: "/invalid" }, { ...check, path: "/large" }, { path: "/redirect", status: 307 },
  ]);
  assert.equal(bad.code, 1);
  assert.deepEqual(JSON.parse(bad.stdout).results.map(r => r.error), [
    "content type mismatch", "JSON value mismatch", "missing JSON field", "invalid JSON",
    "JSON exceeds 1 MiB", "unexpected redirect origin",
  ]);
  const count = requests.length;
  for (const invalid of [
    { path: "//other.invalid" }, { path: "/\\other.invalid" }, { path: "https://other.invalid" },
    { ...check, json: { ok: {} } }, { ...check, typo: true },
  ]) {
    assert.equal((await plan([check, invalid])).code, 2);
  }
  assert.equal((await run(base, "//other.invalid")).code, 2);
  assert.equal(requests.length, count, "a bad plan must make zero requests");
});
