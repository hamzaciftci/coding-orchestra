import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { report, widths, states } from "../../skills/frontend-engineering/scripts/ui-report.mjs";

const cli = fileURLToPath(new URL("../../skills/frontend-engineering/scripts/ui-report.mjs", import.meta.url));
const demo = fileURLToPath(new URL("../fixtures/order-ui/check.mjs", import.meta.url));
const matrix = () => widths.flatMap(width => states.map(state => ({
  width, state, visible: true, noOverflow: true, focusVisible: true, inputPreserved: true, evidence: "test observation",
})));
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), "order-ui-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function run(...args) {
  return spawnSync(process.execPath, args, { encoding: "utf8", timeout: 30000, windowsHide: true });
}

test("UI requires all eight observations with evidence and explicit booleans", t => {
  const rows = matrix();
  assert.equal(report(rows).results.length, 8);
  assert.equal(report(rows).verdict, "passed");
  assert.equal(report(rows.slice(1)).verdict, "unverified");
  assert.equal(report([...rows, rows[0]]).verdict, "unverified");
  rows[0].evidence = " ";
  rows[1].inputPreserved = "true";
  const summary = report(rows);
  assert.equal(summary.verdict, "unverified");
  assert.deepEqual(summary.results[0].missing, ["evidence"]);
  assert.deepEqual(summary.results[1].missing, ["inputPreserved"]);
  const file = join(temp(t), "observations.json");
  writeFileSync(file, JSON.stringify(rows));
  const incomplete = run(cli, file);
  assert.equal(incomplete.status, 2);
  assert.equal(JSON.parse(incomplete.stdout).verdict, "unverified");
  assert.equal(run(cli).status, 2);
});

test("a lost input, overflow and wrong focus fail even when another observation is missing", () => {
  const rows = matrix();
  rows[2].inputPreserved = false;
  rows[4].noOverflow = false;
  rows[5].focusVisible = false;
  const summary = report(rows.slice(0, -1));
  assert.equal(summary.verdict, "failed");
  assert.deepEqual(summary.results.flatMap(r => r.failed), ["inputPreserved", "noOverflow", "focusVisible"]);
});

test("missing screenshot and collisions never pass or overwrite evidence", t => {
  const dir = temp(t);
  const existing = join(dir, "refund-360-error.png");
  writeFileSync(existing, "prior");
  const rows = matrix();
  rows[2].screenshot = existing;
  assert.equal(report(rows).verdict, "unverified");
  const collision = run(demo, "--screenshots", dir);
  assert.equal(collision.status, 2);
  assert.equal(readFileSync(existing, "utf8"), "prior");
  assert.deepEqual(readdirSync(dir), ["refund-360-error.png"]);
  for (const row of rows) {
    row.screenshot = join(dir, `invalid-${row.width}-${row.state}.png`);
    writeFileSync(row.screenshot, Buffer.alloc(128));
  }
  assert.equal(report(rows).verdict, "unverified");
});

test("optional isolated Chromium exercises a failed partial refund and retry at both widths",
  { skip: process.env.ORCHESTRA_UI_BROWSER !== "1" }, t => {
    const dir = temp(t);
    const browser = run(demo, "--screenshots", dir, "--evidence");
    assert.equal(browser.status, 0, browser.stderr);
    const rows = JSON.parse(browser.stdout);
    assert.equal(report(rows).verdict, "passed");
    assert.equal(readdirSync(dir).length, 8);
    for (const { screenshot } of rows) assert.equal(readFileSync(screenshot).subarray(1, 4).toString(), "PNG");
    const file = join(dir, "observations.json");
    writeFileSync(file, browser.stdout);
    assert.equal(run(cli, file).status, 0);
    const repeated = structuredClone(rows);
    repeated[1].screenshot = rows[0].screenshot;
    assert.equal(report(repeated).verdict, "unverified");
    const swapped = structuredClone(rows);
    [swapped[0].screenshot, swapped[4].screenshot] = [swapped[4].screenshot, swapped[0].screenshot];
    assert.equal(report(swapped).verdict, "unverified");
    const corrupted = readFileSync(rows[0].screenshot);
    corrupted.writeUInt32BE(0, 20);
    writeFileSync(rows[0].screenshot, corrupted);
    assert.equal(report(rows).verdict, "unverified");
    unlinkSync(rows[0].screenshot);
    assert.equal(run(cli, file).status, 2);
  });
