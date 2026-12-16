import fs from "node:fs";
import { parseArgs } from "node:util";
import { EXPECTED_SKILLS } from "../lib.mjs";

// A fixed project-relative path keeps this proxy independent of home directories.
export function listingLine(profile, skill) {
  return profile === "description"
    ? skill.name + ": " + skill.description
    : skill.name + ": .agents/skills/" + skill.name + "/SKILL.md";
}

export function options(score) {
  const text = { type: "string" };
  try {
    const { values: { version = "v2", lang = "en", profile, split, json }, positionals: files } =
      parseArgs({ options: { version: text, lang: text, profile: text, split: text,
        ...(score && { json: { type: "boolean" } }) }, allowPositionals: score });
    if (score && !files.length) throw Error();
    if (!["v1", "v2"].includes(version) || !["en", "tr"].includes(lang)) throw Error();
    if (profile !== undefined || split !== undefined) {
      if (!["codex", "description", "direct"].includes(profile) || version !== "v2" ||
          !["dev", "holdout"].includes(split)) throw Error();
    }
    return { version, lang, profile, split, files, asJson: json };
  } catch {
    console.error("usage: node evals/trigger/" + (score ? "score" : "prompt") +
      ".mjs [--version v1|v2] [--lang en|tr] [--profile codex|description|direct --split dev|holdout]" +
      (score ? " <answers.json> [...] [--json]" : ""));
    process.exit(2);
  }
}

export function requests({ profile, split, lang }) {
  if (!profile) {
    const { queries } = JSON.parse(fs.readFileSync(new URL("queries.json", import.meta.url), "utf8"));
    if (queries.length !== 46 || new Set(queries.map(q => q.id)).size !== 46 ||
        queries.some(q => !Number.isInteger(q.id) || q.id < 1 || q.id > 46)) {
      throw Error("queries.json must contain each ID from 1 through 46 exactly once");
    }
    return queries;
  }
  const rows = JSON.parse(fs.readFileSync(new URL("selection.json", import.meta.url), "utf8"));
  const selected = rows.filter(row => row.split === split);
  if (selected.length !== EXPECTED_SKILLS.length * 2 ||
      new Set(rows.map(row => row.id)).size !== rows.length ||
      rows.some(row => !["dev", "holdout"].includes(row.split) || !row.en?.trim() || !row.tr?.trim()) ||
      EXPECTED_SKILLS.some(skill => [true, false].some(inScope =>
        selected.filter(row => row.area === skill && row.inScope === inScope).length !== 1))) {
    throw Error("Expected one positive and one near miss per skill, language and split");
  }
  // Never combine explicit invocation with the two discovery scores. Its
  // denominator is only the seven positive requests that actually name a skill.
  return selected.filter(row => row.inScope || profile !== "direct").map(row => ({
    id: [profile, split, lang, row.id].join("-"),
    q: (profile === "direct" ? "$" + row.area + " " : "") + row[lang],
    expect: [row.inScope ? row.area : null],
  }));
}
