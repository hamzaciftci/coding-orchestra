import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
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
