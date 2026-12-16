import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { apply, broken, createStore } from "../fixtures/order-contract/refunds.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const dir = path.join(root, "evals/fixtures/order-contract");
const cli = "skills/database-api-design/scripts/compare-contracts.mjs";
const old = path.join(dir, "old.json");
const client = JSON.parse(fs.readFileSync(old, "utf8"));

function compare(a, b, expected, language = "") {
  const run = spawnSync(process.execPath, [path.join(root, language, cli), a, b], { cwd: dir, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, expected, run.stdout + run.stderr);
  if (expected === 2) return assert.match(run.stderr, /old|next/);
  return JSON.parse(run.stdout);
}

test("old clients accept staged changes but reject required inputs, renames and new status", () => {
  const ok = compare(old, "compatible.json", 0);
  assert.equal(ok.result, "compatible");
  assert.deepEqual(compare(old, "compatible.json", 0, "locales/tr"), ok);
  const failed = compare(old, "next.json", 1);
  assert.equal(failed.result, "breaking");
  const paths = failed.findings.filter((f) => f.result === "breaking").map((f) => f.path);
  assert.deepEqual(paths.sort(), ["request.currency", "request.language", "response.id", "response.orderId", "response.status"]);
  assert.equal(compare("next.json", old, 1).result, "breaking");
});

test("the direction of the contract, unknown readers and malformed inputs matter", (t) => {
  const tmp = fs.mkdtempSync(path.join(root, "evals/tests/.orders-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  function file(name, contract) {
    const location = path.join(tmp, name);
    fs.writeFileSync(location, JSON.stringify(contract));
    return location;
  }
  const next = (contract) => file("next.json", contract);
  const added = { type: "string", required: false };
  const change = (side, fields) => ({ ...client, [side]: { ...client[side], ...fields } });
  const response = next(change("response", { note: added }));
  for (const [policy, result] of [[undefined, "review"], ["ignore", "compatible"], ["reject", "breaking"]]) {
    const reader = file("reader.json", { ...client, unknownResponseFields: policy });
    assert.equal(compare(reader, response, result === "compatible" ? 0 : 1).result, result);
  }
  for (const [side, fields, result] of [
    ["request", { language: { ...added, enum: ["tr"] } }, "breaking"],
    ["request", { language: added }, "compatible"],
    ["response", { status: { ...added, required: true, enum: ["paid"] } }, "compatible"],
    ["response", { orderId: added }, "breaking"],
    ["response", { orderId: { type: "integer", required: true } }, "breaking"],
    ["request", { note: { ...added, maxLength: 20 } }, "review"],
    ["request", { note: { ...added, type: "object" } }, "review"],
  ]) {
    assert.equal(compare(old, next(change(side, fields)), result === "compatible" ? 0 : 1).result, result);
  }
  compare(old, next(change("request", { note: { ...added, required: "false" } })), 2);
  compare(old, next({}), 2);
  fs.writeFileSync(response, '{"request":{},"request":{},"response":{}}');
  compare(old, response, 2);
  compare(old, "missing.json", 2);
});

const partial = { orderId: "order-1", id: "evt-1", revision: 1, refundedAmount: 2500 };
const full = { ...partial, id: "evt-2", revision: 2, refundedAmount: 10000 };
const crash = () => { throw new Error("interrupted"); };

function check(store, event, outbox) {
  assert.equal(store.refundedAmount, event.refundedAmount);
  assert.equal(store.revision, event.revision);
  assert.equal(store.status, event === partial ? "partially_refunded" : "refunded");
  assert.deepEqual(store.outbox, outbox);
}

// Each scenario must expose the broken implementation through a failed assertion.
const scenarios = {
  async redelivery(handle, store) {
    await handle(store, partial);
    await handle(store, partial);
    check(store, partial, ["evt-1"]);
  },
  async reverseOrder(handle, store) {
    await handle(store, full);
    await handle(store, partial);
    check(store, full, ["evt-2"]);
  },
  async concurrentDuplicate(handle, store) {
    let release;
    const barrier = new Promise((resolve) => { release = resolve; });
    const first = handle(store, partial, { afterRead: () => barrier });
    await handle(store, partial);
    release();
    await first;
    check(store, partial, ["evt-1"]);
  },
  async concurrentRevisions(handle, store) {
    let release;
    const barrier = new Promise((resolve) => { release = resolve; });
    const first = handle(store, partial, { afterRead: () => barrier });
    await handle(store, full);
    release();
    await first;
    check(store, full, ["evt-2"]);
  },
  async interruptedBeforeCommit(handle, store) {
    await assert.rejects(handle(store, partial, { beforeCommit: crash }), /interrupted/);
    assert.deepEqual(store, createStore());
    await handle(store, partial);
    check(store, partial, ["evt-1"]);
  },
  async lostAcknowledgement(handle, store) {
    await assert.rejects(handle(store, partial, { afterCommit: crash }), /interrupted/);
    check(store, partial, ["evt-1"]);
    await handle(store, partial);
    check(store, partial, ["evt-1"]);
  },
};
for (const [name, exercise] of Object.entries(scenarios)) {
  test(`refund ${name} detects the faulty handler and passes the transaction model`, async () => {
    await assert.rejects(exercise(broken, createStore()), assert.AssertionError);
    await exercise(apply, createStore());
  });
}

test("refund amounts stay bounded and a later complete refund replaces the partial total", async () => {
  const store = createStore();
  await apply(store, partial);
  check(store, partial, ["evt-1"]);
  for (const refundedAmount of [1000, -1, 10001, 3.5, NaN]) {
    await assert.rejects(apply(store, { ...full, refundedAmount }), /invalid snapshot|decreasing/);
  }
  await assert.rejects(apply(store, { ...full, orderId: "order-2" }), /invalid snapshot/);
  check(store, partial, ["evt-1"]);
  await apply(store, full);
  check(store, full, ["evt-1", "evt-2"]);
});
