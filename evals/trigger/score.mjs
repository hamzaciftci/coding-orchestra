#!/usr/bin/env node
// Score a model's skill-selection answers.
//
//   node evals/trigger/score.mjs --version v1|v2 <answers.json> [more ...] [--json]
//
// answers.json is the JSON object the model returned for prompt.mjs:
//   {"1": "security-audit", "2": null, ...}

import fs from "node:fs";
import path from "node:path";
import { EXPECTED_SKILLS } from "../lib.mjs";
import { options, requests } from "./profiles.mjs";

const config = options(true);
const { version, files, asJson, profile, split, lang } = config;
const queries = requests(config);
const key = version === "v1" ? "v1" : "expect";
const allowed = new Set(EXPECTED_SKILLS);
if (version === "v1") {
  for (const name of ["bug-fix-refactor", "fullstack-delivery", "general-coding", "ui-ux-polish"]) allowed.add(name);
}
const ids = new Set(queries.map((q) => String(q.id)));

function parseAnswers(raw) {
  const answers = JSON.parse(raw);
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) throw new Error("expected a JSON object");
  for (const id of ids) {
    if (!Object.hasOwn(answers, id)) throw new Error(`missing answer for ID ${id} (use explicit null for no skill)`);
  }
  for (const [id, value] of Object.entries(answers)) {
    if (!ids.has(id)) throw new Error(`unexpected answer ID ${id}`);
    if (value !== null && !allowed.has(value)) throw new Error(`answer ${id} must be a ${version} skill name or null`);
  }
  // JSON.parse keeps the last duplicate. The validated shape is flat with only
  // strings and null, so every colon outside a string belongs to a key.
  const keys = raw.replace(/"(?:[^"\\]|\\.)*"/g, "").match(/:/g);
  if (keys?.length !== ids.size) throw new Error("duplicate answer ID");
  return answers;
}

function score(file) {
  let answers;
  try {
    answers = parseAnswers(fs.readFileSync(file, "utf8"));
  } catch (e) {
    console.error(`${file}: ${e.message}`);
    process.exit(1);
  }
  const r = { file: path.basename(file), correct: 0, total: queries.length, shouldTrigger: 0, triggeredRight: 0, shouldNot: 0, stayedQuiet: 0, loadsOnNoSkillTasks: 0, wrong: [] };
  if (profile) Object.assign(r, { profile, split, lang, missed: 0, wrongSkill: 0, unnecessary: 0, errors: [] });
  for (const q of queries) {
    const got = answers[String(q.id)];
    const accepted = q[key];
    const ok = accepted.includes(got);
    if (profile && !ok) {
      const type = q.expect.includes(null) ? "unnecessary" : got === null ? "missed" : "wrongSkill";
      r[type]++;
      r.errors.push({ id: q.id, type, expected: q.expect[0], got });
    }
    if (ok) r.correct++;
    else r.wrong.push(`${q.id}: got ${got}, accepted ${accepted.join(" | ")}`);
    // The split below always uses the current design's view of which requests need a skill,
    // so the two versions can be compared on the same footing.
    if (q.expect.includes(null)) {
      r.shouldNot++;
      if (got === null) r.stayedQuiet++;
      else r.loadsOnNoSkillTasks++;
    } else {
      r.shouldTrigger++;
      if (ok) r.triggeredRight++;
    }
  }
  return r;
}

const results = files.map(score);
if (asJson) {
  console.log(JSON.stringify(results, null, 2));
} else if (profile) {
  console.log(`Selection proxy / ${profile} / ${lang} / ${split}`);
  console.log("| Answers | Correct | Missed | Wrong skill | Unnecessary |");
  console.log("|---|---:|---:|---:|---:|");
  for (const r of results) {
    const unnecessary = r.shouldNot ? `${r.unnecessary}/${r.shouldNot}` : "N/A";
    console.log(`| ${r.file} | ${r.correct}/${r.total} | ${r.missed} | ${r.wrongSkill} | ${unnecessary} |`);
  }
  for (const r of results) for (const e of r.errors) {
    console.log(`${r.file} / ${e.id} / ${e.type} / expected ${e.expected}, got ${e.got}`);
  }
} else {
  console.log(`Scored against the ${version} intent labels`);
  console.log("| Answers | Matches own design | Right skill on in-scope requests | Loads a skill on out-of-scope requests |");
  console.log("|---|---:|---:|---:|");
  for (const r of results) {
    console.log(`| ${r.file} | ${r.correct}/${r.total} | ${r.triggeredRight}/${r.shouldTrigger} | ${r.loadsOnNoSkillTasks}/${r.shouldNot} |`);
  }
  for (const r of results) if (r.wrong.length) console.log(`\n${r.file}\n  ` + r.wrong.join("\n  "));
}
