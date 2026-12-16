#!/usr/bin/env node
// Export only. Never launch Claude, publish a report or overwrite an existing directory.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { repoRoot } from "../lib.mjs";
import { tasks, formatPrompt } from "./tasks.mjs";

// Exactly the three required fields in any order, with JSON whitespace.
function pattern(answer) {
  const literal = value => JSON.stringify(value).replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const fields = Object.entries(answer).map(([k, v]) => literal(k) + "\\s*:\\s*" + literal(v));
  if (fields.length !== 3) throw new Error("Expected three decisions");
  const orders = ["012", "021", "102", "120", "201", "210"];
  const cases = orders.map(order => [...order].map(i => fields[i]).join("\\s*,\\s*"));
  return "^\\s*\\{\\s*(?:" + cases.join("|") + ")\\s*\\}\\s*$";
}

try {
  const string = { type: "string" };
  const { values: { task: id, lang, out } } = parseArgs({ options: { task: string, lang: string, out: string } });
  const task = tasks.find(t => t.id === id);
  if (!task || !["en", "tr"].includes(lang) || !out?.trim()) {
    throw new Error("Usage: node evals/quality/export-claude.mjs --task ID --lang en|tr --out NEW_DIRECTORY");
  }
  const source = lang === "tr" ? path.join(repoRoot, "locales/tr") : repoRoot;
  const root = path.resolve(out);
  const manifest = JSON.parse(fs.readFileSync(path.join(source, ".claude-plugin/plugin.json"), "utf8"));
  const { name, version, description } = manifest;
  const input = `"skill"\\s*:\\s*"(?:${name}:)?${task.skill}"`;
  const match = pattern(task.expected);
  fs.mkdirSync(root);
  fs.mkdirSync(path.join(root, ".claude-plugin"));
  fs.writeFileSync(path.join(root, ".claude-plugin/plugin.json"), JSON.stringify({ name, version, description }, null, 2) + "\n");
  fs.cpSync(path.join(source, "skills", task.skill), path.join(root, "skills", task.skill), { recursive: true });
  const dir = path.join(root, "evals", id);
  fs.mkdirSync(path.join(dir, "graders"), { recursive: true });
  fs.writeFileSync(path.join(dir, "prompt.md"), formatPrompt(task, lang) + "\n");
  fs.writeFileSync(path.join(dir, "graders/skill.md"), `---\ntype: tool_used\ntool: Skill\ninput_match: '${input}'\n---\n`);
  fs.writeFileSync(path.join(dir, "graders/answer.md"), `---\ntype: regex\ntarget: last_message\npattern: '${match}'\n---\n`);
  console.log(JSON.stringify({ directory: root, task: id, lang, plugin: name, skill: task.skill, modelCalls: 0 }));
} catch (error) {
  console.error(error.code === "EEXIST" ? "Output directory already exists" : error.message);
  process.exitCode = 2;
}
