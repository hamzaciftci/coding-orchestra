#!/usr/bin/env node
// Create a minimal local marketplace in a new, persistent directory.
import fs from "node:fs";
import path from "node:path";
import { EXPECTED_SKILLS, parseFrontmatter, repoRoot } from "../lib.mjs";

const json = file => JSON.parse(fs.readFileSync(file, "utf8"));
const marketplace = ".agents/plugins/marketplace.json";
const market = json(path.join(repoRoot, marketplace));
const roots = new Map([["coding-orchestra", "./"], ["coding-orchestra-tr", "./locales/tr"]]);

function stage(target) {
  if (!target?.trim() || process.argv.length !== 3) throw Error("Usage: node evals/plugins/stage.mjs NEW_DIRECTORY");
  const out = path.resolve(target);
  if (fs.existsSync(out)) throw Error("Use a new marketplace directory. Existing files are preserved.");
  if (market.plugins.length !== roots.size) throw Error("Expected one entry per language");
  const packages = market.plugins.map(plugin => {
    const rel = roots.get(plugin.name);
    if (!rel || plugin.source.source !== "local" || plugin.source.path !== rel) throw Error("Unexpected plugin source");
    roots.delete(plugin.name);
    const source = path.join(repoRoot, rel);
    const manifest = json(path.join(source, "plugin.json"));
    const claude = json(path.join(source, ".claude-plugin/plugin.json"));
    if (manifest.name !== plugin.name || claude.name !== plugin.name || manifest.version !== claude.version) {
      throw Error("Inconsistent plugin names or versions");
    }
    for (const name of EXPECTED_SKILLS) {
      const { data } = parseFrontmatter(fs.readFileSync(path.join(source, "skills", name, "SKILL.md"), "utf8"));
      if (data?.name !== name || data.metadata?.version !== manifest.version) throw Error("Inconsistent skill: " + name);
    }
    plugin.source.path = "./plugins/" + plugin.name;
    return { source, manifest, dest: path.join(out, plugin.source.path) };
  });

  fs.mkdirSync(out);
  for (const { source, manifest, dest } of packages) {
    fs.mkdirSync(path.join(dest, ".codex-plugin"), { recursive: true });
    fs.mkdirSync(path.join(dest, ".claude-plugin"));
    fs.copyFileSync(path.join(source, "plugin.json"), path.join(dest, "plugin.json"));
    // Older CLIs read .codex-plugin/plugin.json and expect flattened metadata.
    const { $schema, extensions, ...common } = manifest;
    const legacy = { ...common, skills: "./skills/", interface: extensions["com.openai"].interface };
    fs.writeFileSync(path.join(dest, ".codex-plugin/plugin.json"), JSON.stringify(legacy, null, 2) + "\n");
    fs.copyFileSync(path.join(source, ".claude-plugin/icon.png"), path.join(dest, ".claude-plugin/icon.png"));
    fs.copyFileSync(path.join(repoRoot, "LICENSE"), path.join(dest, "LICENSE"));
    for (const name of EXPECTED_SKILLS) {
      fs.cpSync(path.join(source, "skills", name), path.join(dest, "skills", name), {
        recursive: true,
        filter(file) {
          const entry = fs.lstatSync(file);
          if (entry.isSymbolicLink()) throw Error("Linked skill resources are unsupported");
          return !path.basename(file).startsWith(".") && (entry.isDirectory() || /\.(md|mjs|yaml)$/.test(file));
        },
      });
    }
  }
  // Publish the index last. A partial copy is never a usable marketplace.
  fs.mkdirSync(path.join(out, path.dirname(marketplace)), { recursive: true });
  fs.writeFileSync(path.join(out, marketplace), JSON.stringify(market, null, 2) + "\n", { flag: "wx" });
  console.log(out);
}

try { stage(process.argv[2]); }
catch (err) { console.error(err.message); process.exitCode = 1; }
