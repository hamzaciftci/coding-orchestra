#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXPECTED_SKILLS } from "../lib.mjs";
import { tasks } from "./tasks.mjs";

export function grade(task, text) {
  const invalid = { status: "unmeasured", reason: "invalid structured output" };
  if (typeof text !== "string") return invalid;
  let data;
  try { data = JSON.parse(text); } catch { return invalid; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return invalid;
  const count = Object.keys(task.schema).length;
  const keys = text.replace(/"(?:[^"\\]|\\.)*"/g, "").match(/:/g);
  if (Object.keys(data).length !== count || keys?.length !== count) return invalid;
  const missed = [];
  for (const [field, type] of Object.entries(task.schema)) {
    const value = data[field];
    if (!Object.hasOwn(data, field)) return invalid;
    const valid = Array.isArray(type) ? type.includes(value)
      : type === "integer" ? Number.isSafeInteger(value)
      : type === "boolean" && typeof value === "boolean";
    if (!valid) return invalid;
    if (value !== task.expected[field]) missed.push(field);
  }
  return { status: missed.length ? "failed" : "passed", missed };
}

export function validate() {
  assert.equal(tasks.length, 14);
  assert.equal(new Set(tasks.map(t => t.id)).size, 14);
  for (const skill of EXPECTED_SKILLS) {
    for (const split of ["development", "validation"]) {
      assert.equal(tasks.filter(t => t.skill === skill && t.split === split).length, 1, skill + "/" + split);
    }
  }
  for (const task of tasks) {
    assert.ok(task.prompt.en.trim() && task.prompt.tr.trim() && task.prompt.en !== task.prompt.tr);
    assert.deepEqual(Object.keys(task.expected).sort(), Object.keys(task.schema).sort());
    assert.equal(grade(task, JSON.stringify(task.positive)).status, "passed", task.id);
    assert.equal(grade(task, JSON.stringify(task.negative)).missed?.length, 1, task.id);
  }
  return { status: "fixtures-validated", tasks: tasks.length, prompts: tasks.length * 2, examples: tasks.length * 2 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (!args.length) console.log(JSON.stringify(validate()));
    else {
      const task = tasks.find(t => t.id === args[0]);
      if (args.length !== 2 || !task) throw new Error("Usage: node evals/quality/check.mjs [task-id answer.json]");
      const result = grade(task, fs.readFileSync(args[1], "utf8"));
      console.log(JSON.stringify(result));
      process.exitCode = { passed: 0, failed: 1, unmeasured: 2 }[result.status];
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
