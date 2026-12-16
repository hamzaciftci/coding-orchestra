import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { repoRoot } from "../lib.mjs";

const history = "evals/results/2026-10-05";
const read = (root, file) => fs.readFileSync(path.join(root, file), "utf8");
const json = (root, file) => JSON.parse(read(root, file));
const write = (root, file, data) => fs.writeFileSync(path.join(root, file), data);
const marketPath = ".claude-plugin/marketplace.json";
const version = json(repoRoot, marketPath).metadata.version;

function cli(cwd, script, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

function temporary(t) {
  const root = fs.mkdtempSync(path.join(repoRoot, "evals/tests/.validation-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function fixture(t) {
  const root = temporary(t);
  for (const file of ["evals/validate.mjs", "evals/lib.mjs", `${history}/audit.json`, "skills",
    "locales/tr/skills", ".claude-plugin", "locales/tr/.claude-plugin", "CHANGELOG.md"]) {
    fs.cpSync(path.join(repoRoot, file), path.join(root, file), { recursive: true });
  }
  return root;
}

test("all six historical answer files reproduce the recorded scores", () => {
  for (const v of ["v1", "v2"]) {
    const files = fs.readdirSync(path.join(repoRoot, history, "trigger")).filter((f) => f.startsWith(v)).sort();
    const result = cli(repoRoot, "evals/trigger/score.mjs", "--version", v, "--json",
      ...files.map((f) => `${history}/trigger/${f}`));
    assert.equal(result.status, 0, result.stderr);
    const rows = JSON.parse(result.stdout);
    assert.deepEqual(rows.map((r) => [r.correct, r.triggeredRight, r.loadsOnNoSkillTasks]), v === "v1"
      ? [[46, 32, 6], [46, 32, 4]]
      : [[46, 32, 0], [45, 31, 0], [46, 32, 0], [46, 32, 0]]);
  }
});

test("incomplete, duplicate, unknown and malformed answers receive no score", (t) => {
  const root = temporary(t);
  const answers = json(repoRoot, `${history}/trigger/v2-en-haiku.json`);
  const changed = (values) => JSON.stringify({ ...answers, ...values });
  for (const [raw, message] of [
    [changed({ 46: undefined }), /missing answer for ID 46/],
    [changed({ 47: null }), /unexpected answer ID 47/],
    [changed({ 1: "general-coding" }), /v2 skill name/],
    [changed({ 1: false }), /v2 skill name/],
    [changed({ 1: ["security-audit"] }), /v2 skill name/],
    [JSON.stringify([answers]), /expected a JSON object/],
    [changed({}).replace("{", '{"1":null,'), /duplicate answer ID/],
  ]) {
    write(root, "answers.json", raw);
    const result = cli(repoRoot, "evals/trigger/score.mjs", "--json", path.join(root, "answers.json"));
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, message);
  }
});

test("the matching release tag passes with the documented historical warning", () => {
  const result = cli(repoRoot, "evals/validate.mjs", "--expect-version", `v${version}`);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /14 skills checked \(7 en, 7 tr\): 0 error/);
  assert.match(result.stdout, /warn .*run 11 .*score implies 10 misses, listed 9/);
  assert.equal(cli(repoRoot, "evals/validate.mjs", "--expect-version", "latest").status, 2);
});

test("missing skills in both locales, duplicate plugins and a wrong tag fail", (t) => {
  const root = fixture(t);
  for (const dir of ["skills", "locales/tr/skills"]) {
    fs.unlinkSync(path.join(root, dir, "testing-qa/SKILL.md"));
  }
  const market = json(root, marketPath);
  market.plugins[1] = market.plugins[0];
  write(root, marketPath, JSON.stringify(market));
  const result = cli(root, "evals/validate.mjs", "--expect-version", "99.0.0");
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /skills: missing expected skill: testing-qa/);
  assert.match(result.stdout, /locales\/tr\/skills: missing expected skill: testing-qa/);
  assert.match(result.stdout, /expected exactly one entry for coding-orchestra-tr/);
  assert.match(result.stdout, /expected release 99\.0\.0/);
});

test("version drift, misplaced plugin sources, stale changelog and new audit discrepancies fail", (t) => {
  const root = fixture(t);
  const market = json(root, marketPath);
  market.metadata.version = "0.0.1";
  market.plugins[0].source = "./locales/tr";
  delete market.plugins[1].version;
  write(root, marketPath, JSON.stringify(market));
  const manifest = ".claude-plugin/plugin.json";
  write(root, manifest, JSON.stringify({ ...json(root, manifest), version: "0.0.1" }));
  write(root, "CHANGELOG.md", `## [0.0.1]\nSee [${version}]\n`);
  const file = `${history}/audit.json`;
  const audit = json(root, file);
  audit.runs[0].basic--;
  write(root, file, JSON.stringify(audit));
  const result = cli(root, "evals/validate.mjs");
  assert.equal(result.status, 1, result.stderr);
  for (const pattern of [/metadata.version must match/, /coding-orchestra source must be/,
    /coding-orchestra-tr version must match/, /plugin.json: version 0\.0\.1/,
    /latest release heading/, /ERROR .*run 1 .*score implies 1 misses/]) assert.match(result.stdout, pattern);
});

test("skill metadata, portable links, Codex fields and script parity are checked", (t) => {
  const root = fixture(t);
  const doc = "skills/backend-engineering/SKILL.md";
  write(root, doc, read(root, doc) + "\n[Outside](../../CHANGELOG.md)\n");
  const other = "skills/frontend-engineering/SKILL.md";
  write(root, other, read(root, other).replace("metadata:", "name: frontend-engineering\nmetadata:"));
  write(root, "skills/testing-qa/agents/openai.yaml", "interface:\n  display_name: \"  \"\n");
  fs.appendFileSync(path.join(root, "skills/deployment-readiness/scripts/smoke.mjs"), "\n");
  const result = cli(root, "evals/validate.mjs");
  assert.equal(result.status, 1, result.stderr);
  for (const pattern of [/broken relative link/, /duplicate frontmatter key/, /nonempty interface.display_name/,
    /script differs between languages/]) assert.match(result.stdout, pattern);
});
