#!/usr/bin/env node
// Compare the context footprint of v1 (git tag v1.1.0) with the current skills.
//
//   node evals/context-cost.mjs [--lang en|tr] [--json]
//   node evals/context-cost.mjs --table --lang en|tr
//   node evals/context-cost.mjs --check-readme
//
// Three kinds of cost are reported, because they are paid at different times:
//   listing     name + description, or name + sample path for the Codex proxy
//   on trigger  the SKILL.md body, loaded when a skill activates
//   on demand   reference files, loaded only if the task needs them
// Token figures are character-based estimates for comparison, not billing.

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { repoRoot, V1_REF, V1_ROOTS, parseFrontmatter, gitList, gitShow, estTokens } from "./lib.mjs";
import { currentCosts, matchesTable, table } from "./context-table.mjs";

let values;
try {
  const flag = { type: "boolean" };
  ({ values } = parseArgs({ options: { lang: { type: "string", default: "en" }, json: flag, table: flag, "check-readme": flag } }));
  if (!["en", "tr"].includes(values.lang) || [values.json, values.table, values["check-readme"]].filter(Boolean).length > 1) throw Error();
} catch {
  console.error("usage: node evals/context-cost.mjs [--lang en|tr] [--json | --table | --check-readme]");
  process.exit(2);
}
const { lang, json: asJson } = values;
const tok = (t) => estTokens(t, lang);
if (values.table) {
  console.log(table(lang));
} else if (values["check-readme"]) {
  for (const [language, file] of [["en", "README.md"], ["tr", "README.tr.md"]]) {
    if (!matchesTable(fs.readFileSync(path.join(repoRoot, file), "utf8"), language)) {
      console.error(file + " missing or stale. Regenerate with node evals/context-cost.mjs --table --lang " + language);
      process.exitCode = 1;
    } else console.log(file + " context table OK");
  }
} else {
  report();
}

function loadV1() {
  const skills = {};
  for (const name of gitList(V1_REF, V1_ROOTS[lang])) {
    const text = gitShow(V1_REF, `${V1_ROOTS[lang]}/${name}/SKILL.md`);
    const { data, body } = parseFrontmatter(text);
    skills[name] = { description: tok(`${data.name}: ${data.description}`), body: tok(body), references: 0 };
  }
  return skills;
}

function summarize(set) {
  const rows = Object.values(set);
  const sum = (key) => rows.reduce((n, row) => n + row[key], 0);
  return {
    skills: rows.length,
    alwaysOn: sum("description"),
    bodyTotal: sum("body"),
    bodyMax: Math.max(...rows.map(row => row.body)),
    bodyMean: Math.round(sum("body") / rows.length),
    referencesTotal: sum("references"),
  };
}

function report() {
  const old = loadV1(), current = currentCosts(lang);
  const v1 = summarize(old), v2 = summarize(current);
  const scenarios = [
    { name: "Unrelated coding task, when the base skill triggers", v1: old["general-coding"].body, v2Min: 0, v2Max: 0 },
    { name: "Fix a bug, when the bug-fix skill triggers", v1: old["bug-fix-refactor"].body, v2Min: 0, v2Max: 0 },
    ...[
      ["Security audit", "security-audit"],
      ["Add an API endpoint", "backend-engineering"],
      ["Write a migration", "database-api-design"],
      ["Polish a UI", "frontend-engineering"],
      ["Pre-deploy check", "deployment-readiness"],
    ].map(([name, skill]) => ({
      name, v1: old[skill].body + (skill === "frontend-engineering" ? old["ui-ux-polish"].body : 0),
      v2Min: current[skill].body, v2Max: current[skill].body + current[skill].references,
    })),
    {
      name: "Full production delivery (orchestrator + every specialist it names)",
      v1: v1.bodyTotal,
      v2Min: current["production-delivery"].body + current["production-delivery"].references,
      v2Max: v2.bodyTotal + v2.referencesTotal,
    },
  ];
  const result = { lang, v1, v2, scenarios, bySkill: current,
    codexListing: Object.values(current).reduce((n, row) => n + row.codex, 0) };
  if (asJson) return console.log(JSON.stringify(result, null, 2));

  const pct = (a, b) => (b === 0 ? "n/a" : `${a <= b ? "-" : "+"}${Math.abs(Math.round((1 - a / b) * 100))}%`);
  const out = [];
  out.push(`## Context footprint (${lang}, estimated tokens)`);
  out.push("");
  out.push(`| | v1 (${V1_REF}) | current | change |`);
  out.push("|---|---:|---:|---:|");
  out.push(`| Skills | ${result.v1.skills} | ${result.v2.skills} | |`);
  out.push(`| Always-on listing (all skills) | ${result.v1.alwaysOn} | ${result.v2.alwaysOn} | ${pct(result.v2.alwaysOn, result.v1.alwaysOn)} |`);
  out.push(`| SKILL.md body, mean | ${result.v1.bodyMean} | ${result.v2.bodyMean} | ${pct(result.v2.bodyMean, result.v1.bodyMean)} |`);
  out.push(`| SKILL.md body, largest | ${result.v1.bodyMax} | ${result.v2.bodyMax} | ${pct(result.v2.bodyMax, result.v1.bodyMax)} |`);
  out.push(`| All SKILL.md bodies | ${result.v1.bodyTotal} | ${result.v2.bodyTotal} | ${pct(result.v2.bodyTotal, result.v1.bodyTotal)} |`);
  out.push(`| Reference files (on demand) | ${result.v1.referencesTotal} | ${result.v2.referencesTotal} | |`);
  out.push("");
  out.push("| Request | v1 loads | current, body only | current, body + all its references |");
  out.push("|---|---:|---:|---:|");
  for (const s of scenarios) {
    out.push(`| ${s.name} | ${s.v1} | ${s.v2Min} (${pct(s.v2Min, s.v1)}) | ${s.v2Max} (${pct(s.v2Max, s.v1)}) |`);
  }
  out.push("", "### Current skills (" + lang + ", estimated tokens)", "",
    "| Skill | Name + description | Codex (name + path) | Body | All references |", "|---|---:|---:|---:|---:|");
  for (const [name, row] of Object.entries(current)) {
    out.push(`| ${name} | ${row.description} | ${row.codex} | ${row.body} | ${row.references} |`);
  }
  out.push(`| Total | ${v2.alwaysOn} | ${result.codexListing} | ${v2.bodyTotal} | ${v2.referencesTotal} |`);
  console.log(out.join("\n"));
}
