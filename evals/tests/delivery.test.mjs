import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../skills/production-delivery/scripts/delivery.mjs", import.meta.url));
const route = "app/api/orders/route.ts";
const page = "app/orders/page.tsx";
const spec = "tests/orders.test.ts";
const api = "lib/orders.ts";
const client = "lib/client.ts";

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orders review "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  const cwd = path.join(dir, "repo");
  fs.mkdirSync(cwd);
  const env = { ...process.env, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: path.join(dir, "empty.gitconfig"),
    GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.invalid",
    GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.invalid" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY"]) delete env[key];
  const git = (...args) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
  const write = (name, text) => {
    const file = path.join(cwd, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  // Synthetic objects in a disposable directory, detached from any user repository or hooks.
  const snapshot = () => {
    git("add", ".");
    const oid = git("commit-tree", git("write-tree"), "-m", "fixture");
    write(".git/HEAD", oid + "\n");
    return oid;
  };
  const input = (name, findings) => {
    const file = path.join(dir, name + ".json");
    fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, findings }));
    return file;
  };
  const run = (...args) => spawnSync(process.execPath, [script, cwd, ...args], { cwd, env, encoding: "utf8" });
  const report = (...args) => {
    const result = run("--json", ...args);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  git("init", "--quiet", "--template=");
  write(route, "import { order } from '../../../lib/orders';\nexport const GET = () => order();\n");
  write(api, "export const order = () => 'placed';\n");
  write(client, "export const getOrders = () => fetch('/api/orders');\n");
  write(page, "import { getOrders } from '@/lib/client';\n");
  write(spec, "import { getOrders } from '../lib/client';\n");
  write("README.md", "Orders\n");
  const base = snapshot();
  return { base, write, git, snapshot, input, run, report, cwd };
}

test("working tree includes staged, unstaged and untracked changes with clients and tests", (t) => {
  const f = fixture(t);
  f.write(api, "export const order = () => 'shipped';\n");
  f.git("add", api);
  f.write("README.md", "Order changes\n");
  f.write("extra.ts", "import { order } from './lib/orders';\n");
  f.write(".env.local", "FAKE_VALUE=must-not-be-printed");
  const before = f.git("status", "--porcelain");
  const result = f.report();
  assert.equal(f.git("status", "--porcelain"), before);
  assert.deepEqual(result.scope, { base: f.base, head: "WORKTREE", includesUntracked: true });
  assert.deepEqual(result.changed, ["README.md", "extra.ts", api]);
  for (const file of [route, page, client, spec]) assert.ok(result.dependencies.includes(file), file);
  assert.deepEqual(result.clients, [client]);
  assert.deepEqual(result.tests, [spec]);
  assert.deepEqual(result.specialists, ["backend-engineering", "database-api-design", "frontend-engineering", "testing-qa"]);
  assert.ok(result.uncertainties.length);
  assert.doesNotMatch(JSON.stringify(result), /FAKE_VALUE|must-not-be-printed|\.env/);
});

test("commit range ignores dirty files and Markdown-only changes select no specialists", (t) => {
  const f = fixture(t);
  f.write(route, "import { order } from '../../../lib/orders';\nexport const GET = () => ({ status: order() });\n");
  const head = f.snapshot();
  f.write(client, "export const getOrders = () => null;\n");
  const range = f.report("--base", f.base, "--head", head);
  assert.deepEqual(range.scope, { base: f.base, head, includesUntracked: false });
  assert.deepEqual(range.changed, [route]);
  assert.deepEqual(range.clients, [client]);
  assert.ok(range.dependencies.includes(api));
  assert.deepEqual(range.tests, [spec]);
  f.write(client, "export const getOrders = () => fetch('/api/orders');\n");
  f.write("README.md", "Revised copy\n");
  const docs = f.report();
  assert.deepEqual(docs.changed, ["README.md"]);
  assert.deepEqual(docs.specialists, []);
  assert.deepEqual(docs.dependencies, []);
  assert.equal(f.run("--head", "missing-revision").status, 2);
});

test("reviewers merge by ID and stale evidence cannot silently become verified", (t) => {
  const f = fixture(t);
  const findings = f.input("review", [
    { id: "orders-status", specialist: "backend-engineering", files: [route], status: "verified", log: "sensitive log" },
    { id: "orders-status", specialist: "testing-qa", files: [route, spec], status: "verified" },
  ]);
  const first = f.report("--findings", findings);
  assert.equal(first.schemaVersion, 1);
  assert.equal(first.findings.length, 1);
  assert.doesNotMatch(JSON.stringify(first), /sensitive log/);
  const [issue] = first.findings;
  assert.deepEqual(issue.specialists, ["backend-engineering", "testing-qa"]);
  assert.deepEqual(issue.evidence.map((e) => e.file), [route, spec]);
  for (const e of issue.evidence) assert.match(e.sha256, /^[a-f0-9]{64}$/);
  assert.equal(issue.status, "verified");
  const previous = f.input("previous", first.findings);
  f.write("README.md", "Change unrelated to evidence");
  assert.deepEqual(f.report("--previous", previous).findings, first.findings);
  f.write(route, "export const GET = () => ({ status: 'NEW' });\n");
  const stale = f.report("--previous", previous);
  assert.equal(stale.findings[0].status, "needs-verification");
  const next = f.input("next", stale.findings);
  assert.equal(f.report("--previous", next).findings[0].status, "needs-verification");
  assert.equal(f.report("--previous", next, "--findings", findings).findings[0].status, "verified");
  const md = f.run("--previous", previous);
  assert.equal(md.status, 0);
  assert.match(md.stdout, /orders-status.*needs-verification/);
  assert.doesNotMatch(md.stdout, /sensitive log|export const/);
  fs.unlinkSync(path.join(f.cwd, spec));
  assert.equal(f.report("--previous", previous).findings[0].evidence[1].sha256, null);
});

test("unsafe, sensitive and malformed evidence is rejected", (t) => {
  const f = fixture(t);
  for (const file of [".env.local", "../outside.ts", "config/secrets.json", "C:/file"]) {
    const bad = f.input("bad", [{ id: "orders", specialist: "testing-qa", files: [file], status: "verified" }]);
    assert.equal(f.run("--findings", bad).status, 2);
  }
  const invalid = f.input("invalid", []);
  fs.writeFileSync(invalid, '{"schemaVersion":2,"findings":[]}');
  assert.equal(f.run("--previous", invalid).status, 2);
});
