import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { repoRoot } from "../lib.mjs";
import { tasks } from "../quality/tasks.mjs";
import { grade, validate } from "../quality/check.mjs";

// Every test that enables trials goes through the local simulator.
function run(args, code = 0) {
  assert.ok(!args.includes("--enable") || args.includes("--mock"));
  const p = spawnSync(process.execPath, ["evals/quality/run.mjs", ...args],
    { cwd: repoRoot, encoding: "utf8", timeout: 60000, windowsHide: true });
  assert.equal(p.status, code, p.stderr + p.stdout);
  return p.stdout.trim() ? p.stdout.trim().split(/\r?\n/).map(s => JSON.parse(s)) : [];
}
const mock = ["--mock", "--task", "snapshot-race", "--enable"];
const bounded = [...mock, "--max-calls", "6"];

test("seven skills each have development and validation cases in two languages", () => {
  assert.deepEqual(validate(), { status: "fixtures-validated", tasks: 14, prompts: 28, examples: 28 });
  assert.equal(new Set(tasks.flatMap(t => Object.values(t.prompt))).size, 28);
  for (const task of tasks) {
    assert.equal(grade(task, JSON.stringify(task.positive)).status, "passed");
    assert.equal(grade(task, JSON.stringify(task.negative)).status, "failed");
    assert.equal(Object.keys(task.schema).length, 3);
    for (const [key, type] of Object.entries(task.schema)) {
      const value = task.expected[key];
      const other = Array.isArray(type) ? type.find(v => v !== value) : type === "integer" ? value + 1 : !value;
      const input = { ...task.positive, [key]: other };
      assert.deepEqual(grade(task, JSON.stringify(input)), { status: "failed", missed: [key] });
      delete input[key];
      assert.equal(grade(task, JSON.stringify(input)).status, "unmeasured");
    }
  }
});

test("malformed, duplicate, extra and mistyped answers cannot pass", () => {
  const task = tasks.find(t => t.id === "snapshot-race");
  const answer = JSON.stringify(task.positive);
  for (const invalid of ["", "null", "[]", "answer: " + answer,
    answer.replace("{", '{"revision":3,'), answer.replace("{", '{"extra":1,'),
    JSON.stringify({ ...task.positive, revision: "4" })]) {
    assert.equal(grade(task, invalid).status, "unmeasured");
  }
});

test("planning is the default, independent of the trial cap", () => {
  const plan = run([]);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].enabled, false);
  assert.equal(plan[0].plannedCalls, 42);
  const full = run(["--agent", "claude", "--lang", "both", "--split", "all", "--max-calls", "168"]);
  assert.equal(full.length, 1);
  assert.equal(full[0].plannedCalls, 168);
  for (const flags of [[], ["--max-calls", "5"], ["--max-calls", "NaN"], ["--max-calls", "6.5"]]) {
    const stopped = run([...mock, ...flags], 2);
    assert.deepEqual(stopped.map(row => row.type), ["plan"]);
  }
  assert.deepEqual(run([...bounded, "--runs", "2"], 2), []);
});

test("Claude plugin and isolated Codex simulations record every paired repetition", () => {
  for (const [agent, baseline, lang] of [["claude", "v2.0.0", "tr"], ["codex", "none", "en"]]) {
    const records = run([...bounded, "--agent", agent, "--lang", lang, "--baseline", baseline]);
    assert.equal(records[0].type, "plan");
    assert.equal(records.at(-1).status, "simulation");
    assert.equal(records.at(-1).attempted, 6);
    const trials = records.slice(1, -1);
    for (const condition of [baseline, "candidate"]) {
      assert.deepEqual(trials.filter(r => r.condition === condition).map(r => r.repetition), [1, 2, 3]);
    }
    for (const row of trials) {
      assert.equal(row.mock, true);
      assert.equal(row.cliVersion, `mock-${agent} 1.2.3`);
      assert.equal(row.model, "mock-v1");
      assert.equal(row.lang, lang);
      assert.equal(row.commit, records[0].commits[row.condition]);
      assert.ok(row.durationMs >= 0);
      assert.ok(row.usage.output > 0);
      assert.equal(row.status, "passed");
    }
  }
});

test("missing evidence stops trials, measured wrong answers stay visible", () => {
  for (const [agent, model] of [["claude", "mock-no-plugin"], ["codex", "mock-no-usage"],
    ["codex", "mock-invalid"], ["codex", "mock-unexpected-tool"]]) {
    const rows = run([...bounded, "--agent", agent, "--model", model], 2);
    assert.equal(rows[1].status, "unmeasured");
    assert.equal(rows.at(-1).status, "incomplete");
    assert.equal(rows.at(-1).attempted, 1);
  }
  const rows = run([...bounded, "--model", "mock-wrong"], 1);
  assert.equal(rows.at(-1).totals.candidate.failed, 3);
  assert.equal(rows.at(-1).totals["v2.0.0"].failed, 3);
});

test("offline Claude export isolates one localized plugin and grades skill and answer separately", (t) => {
  const folder = fs.mkdtempSync(path.join(repoRoot, "evals/quality/.export-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 }));
  for (const [lang, id] of [["en", "old-decoder"], ["tr", "snapshot-race"]]) {
    const task = tasks.find(t => t.id === id);
    const out = path.join(folder, lang);
    const runExport = () => spawnSync(process.execPath,
      ["evals/quality/export-claude.mjs", "--task", id, "--lang", lang, "--out", out], { cwd: repoRoot, encoding: "utf8" });
    const result = runExport();
    assert.equal(result.status, 0, result.stderr);
    const { plugin, modelCalls } = JSON.parse(result.stdout);
    assert.equal(modelCalls, 0);
    assert.equal(plugin, lang === "tr" ? "coding-orchestra-tr" : "coding-orchestra");
    assert.deepEqual(fs.readdirSync(path.join(out, "skills")), [task.skill]);
    const read = name => fs.readFileSync(path.join(out, "evals", id, name), "utf8");
    assert.ok(read("prompt.md").includes(task.prompt[lang]));
    const skill = new RegExp(read("graders/skill.md").match(/^input_match: '(.+)'$/m)[1]);
    assert.ok(skill.test(JSON.stringify({ skill: plugin + ":" + task.skill })));
    assert.ok(!skill.test(JSON.stringify({ skill: "other:" + task.skill })));
    const answer = new RegExp(read("graders/answer.md").match(/^pattern: '(.+)'$/m)[1]);
    assert.ok(answer.test(JSON.stringify(Object.fromEntries(Object.entries(task.positive).reverse()), null, 2)));
    assert.ok(!answer.test(JSON.stringify(task.negative)));
    assert.ok(!answer.test(JSON.stringify({ ...task.positive, extra: true })));
    assert.equal(runExport().status, 2);
  }
});
