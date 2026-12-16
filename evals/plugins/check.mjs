#!/usr/bin/env node
// codex plugin list --json | node evals/plugins/check.mjs [direct-skills-directory ...]
// No implicit home or project lookup. Inspect only the supplied inventory and paths.
import fs from "node:fs";
import path from "node:path";
import { EXPECTED_SKILLS } from "../lib.mjs";

function check({ installed }, dirs) {
  if (!Array.isArray(installed)) throw Error("Expected codex plugin list --json output");
  for (const entry of installed) {
    if (!entry || typeof entry.name !== "string" || !entry.name.trim() ||
        typeof entry.pluginId !== "string" || !entry.pluginId.trim() ||
        typeof entry.enabled !== "boolean" || ("installed" in entry && entry.installed !== true)) {
      throw Error("Invalid installed plugin entry");
    }
  }
  const active = installed.filter(plugin => plugin.enabled && ["coding-orchestra", "coding-orchestra-tr"].includes(plugin.name));
  const names = active.map(p => p.pluginId);
  const copies = new Map(EXPECTED_SKILLS.map(name => [name, [...names]]));
  for (const dir of new Set(dirs.map(d => fs.realpathSync(d)))) {
    if (!fs.statSync(dir).isDirectory()) throw Error("Expected a skills directory");
    for (const [name, sources] of copies) {
      if (fs.existsSync(path.join(dir, name, "SKILL.md"))) sources.push(dir);
    }
  }
  const collisions = [...copies].filter(([, sources]) => sources.length > 1).map(([skill, sources]) => ({ skill, sources }));
  const bothLanguages = new Set(active.map(p => p.name)).size > 1;
  return { active: names, bothLanguages, collisions };
}

try {
  if (process.stdin.isTTY) throw Error("Pipe codex plugin list --json into this command");
  const result = check(JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, "")), process.argv.slice(2));
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.collisions.length ? 1 : 0;
} catch (error) {
  console.error("Could not inspect plugin inventory. Provide Codex JSON and existing skills directories.");
  process.exitCode = 2;
}
