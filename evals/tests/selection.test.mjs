import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { currentCosts, matchesTable, table } from "../context-table.mjs";
import { EXPECTED_SKILLS, repoRoot } from "../lib.mjs";
import { requests } from "../trigger/profiles.mjs";

function cli(script, ...args) {
  const r = spawnSync(process.execPath, ["evals/" + script + ".mjs", ...args], { cwd: repoRoot, encoding: "utf8" });
  assert.ifError(r.error);
  return r;
}
function ok(...args) {
  const result = cli(...args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
function answerFile(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "selection-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return (data) => {
    const file = path.join(dir, "answers.json");
    fs.writeFileSync(file, JSON.stringify(data));
    return file;
  };
}

test("the 46 historical queries and score shape stay separate from profile runs", () => {
  assert.equal(requests({}).length, 46);
  const [r] = JSON.parse(ok("trigger/score", "--version", "v2", "--json",
    "evals/results/2026-10-05/trigger/v2-en-sonnet.json"));
  assert.deepEqual([r.total, r.correct, r.shouldTrigger, r.shouldNot], [46, 45, 32, 14]);
  assert.equal("profile" in r, false);
});

test("dev and holdout have disjoint prompts in both languages and balanced near misses", () => {
  const prompts = new Set();
  for (const lang of ["en", "tr"]) {
    for (const split of ["dev", "holdout"]) {
      const codex = requests({ lang, split, profile: "codex" });
      const described = requests({ lang, split, profile: "description" });
      assert.deepEqual(codex.map(row => row.q), described.map(row => row.q));
      assert.deepEqual(codex.flatMap(row => row.expect).filter(Boolean).sort(), EXPECTED_SKILLS);
      assert.equal(codex.filter(row => row.expect[0] === null).length, 7);
      for (const row of codex) prompts.add(row.q);
      const direct = requests({ lang, split, profile: "direct" });
      assert.equal(direct.length, 7);
      for (const row of direct) assert.ok(row.q.startsWith("$" + row.expect[0] + " "));
    }
  }
  assert.equal(prompts.size, 56);
});

test("discovery and explicit invocation have separate prompts and incompatible answer IDs", (t) => {
  const write = answerFile(t);
  const flags = ["--split", "holdout", "--lang", "tr", "--profile"];
  const file = write(Object.fromEntries(requests({ split: "holdout", lang: "tr", profile: "direct" })
    .map(row => [row.id, row.expect[0]])));
  for (const profile of ["description", "codex", "direct"]) {
    const prompt = ok("trigger/prompt", ...flags, profile);
    assert.equal(prompt.includes(".agents/skills/testing-qa/SKILL.md"), profile !== "description");
    assert.equal(prompt.includes("$testing-qa"), profile === "direct");
    const result = cli("trigger/score", ...flags, profile, file, "--json");
    if (profile === "direct") {
      const [row] = JSON.parse(result.stdout);
      assert.deepEqual([row.profile, row.split, row.lang, row.correct, row.shouldNot], ["direct", "holdout", "tr", 7, 0]);
    } else {
      assert.equal(result.status, 1);
      assert.equal(result.stdout, "");
    }
  }
  assert.equal(cli("trigger/prompt", "--profile", "codex").status, 2);
  assert.equal(cli("trigger/prompt", "--version", "v1", ...flags, "direct").status, 2);
});

test("synthetic answers separate missing activations, wrong skills and unnecessary loads", (t) => {
  const write = answerFile(t);
  const rows = requests({ lang: "en", split: "dev", profile: "codex" });
  const answers = Object.fromEntries(rows.map(q => [q.id, q.expect[0]]));
  const [missed, wrong] = rows.filter(q => q.expect[0]);
  const extra = rows.find(q => !q.expect[0]);
  answers[missed.id] = null;
  answers[wrong.id] = missed.expect[0];
  answers[extra.id] = "testing-qa";
  const args = ["--profile", "codex", "--split", "dev", "--lang", "en", "--json"];
  const [result] = JSON.parse(ok("trigger/score", ...args, write(answers)));
  assert.deepEqual([result.total, result.correct, result.missed, result.wrongSkill, result.unnecessary], [14, 11, 1, 1, 1]);
  assert.deepEqual(result.errors.map(e => e.type).sort(), ["missed", "unnecessary", "wrongSkill"]);
  delete answers[missed.id];
  assert.equal(cli("trigger/score", ...args, write(answers)).status, 1);
});

test("context profiles reconcile with the v1 baseline and both localized README tables", () => {
  assert.equal(cli("context-cost", "--lang", "unknown").status, 2);
  assert.equal(cli("context-cost", "--json", "--table").status, 2);
  for (const lang of ["en", "tr"]) {
    const args = ["--lang", lang];
    const result = JSON.parse(ok("context-cost", ...args, "--json"));
    assert.equal(result.v1.alwaysOn, lang === "en" ? 661 : 878);
    assert.equal(result.scenarios.length, 8);
    assert.deepEqual(result.bySkill, currentCosts(lang));
    assert.deepEqual(Object.keys(result.bySkill), EXPECTED_SKILLS);
    const sum = (key) => Object.values(result.bySkill).reduce((a, row) => a + row[key], 0);
    assert.equal(result.v2.alwaysOn, sum("description"));
    assert.equal(result.v2.bodyTotal, sum("body"));
    assert.equal(result.v2.referencesTotal, sum("references"));
    assert.equal(result.codexListing, sum("codex"));
    const markdown = ok("context-cost", "--table", ...args).trimEnd();
    assert.equal(markdown, table(lang));
    assert.ok(matchesTable("Intro\n" + markdown + "\nOutro", lang));
    assert.equal(matchesTable(markdown.replace("testing-qa", "missing"), lang), false);
    assert.equal(matchesTable(markdown + markdown, lang), false);
  }
  assert.match(ok("context-cost", "--check-readme"), /README\.md context table OK\s+README\.tr\.md context table OK/);
});
