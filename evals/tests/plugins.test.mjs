import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { repoRoot, EXPECTED_SKILLS, walkFiles } from "../lib.mjs";

const marketFile = ".agents/plugins/marketplace.json";
const json = file => JSON.parse(fs.readFileSync(file, "utf8"));
const market = json(path.join(repoRoot, marketFile));
const script = file => path.join(repoRoot, "evals/plugins", file + ".mjs");
const node = (name, args, input) => spawnSync(process.execPath, [script(name), ...args], {
  input, encoding: "utf8", windowsHide: true, timeout: 15000,
});

function stage(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "orchestra marketplace "));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
  const out = path.join(tmp, "release");
  const result = node("stage", [out]);
  assert.equal(result.status, 0, result.stderr);
  return { tmp, out };
}

test("Codex marketplace mirrors Claude names and versions, includes matching square icons", () => {
  assert.equal(market.name, "coding-orchestra");
  assert.deepEqual(market.plugins.map(p => p.name), ["coding-orchestra", "coding-orchestra-tr"]);
  assert.deepEqual(market.plugins.map(p => p.source.path), ["./", "./locales/tr"]);
  const version = json(path.join(repoRoot, ".claude-plugin/marketplace.json")).metadata.version;
  for (const entry of market.plugins) {
    assert.equal(entry.source.source, "local");
    assert.equal(entry.policy.installation, "AVAILABLE");
    const root = path.join(repoRoot, entry.source.path);
    const manifest = json(path.join(root, "plugin.json"));
    const claude = json(path.join(root, ".claude-plugin/plugin.json"));
    for (const plugin of [manifest, claude]) {
      assert.equal(plugin.name, entry.name);
      assert.equal(plugin.version, version);
    }
    assert.equal(manifest.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
    assert.ok(!("skills" in manifest) && !("interface" in manifest));
    const ui = manifest.extensions["com.openai"].interface;
    assert.equal(ui.logo, "./.claude-plugin/icon.png");
    const icon = fs.readFileSync(path.join(root, ui.logo));
    assert.equal(icon.subarray(0, 16).toString("hex"), "89504e470d0a1a0a0000000d49484452");
    assert.ok(icon.readUInt32BE(16) >= 512);
    assert.equal(icon.readUInt32BE(16), icon.readUInt32BE(20));
    assert.deepEqual(icon, fs.readFileSync(path.join(repoRoot, ".claude-plugin/icon.png")));
  }
});

test("staging includes only one language per package and refuses to replace an existing directory", t => {
  const { out } = stage(t);
  const staged = json(path.join(out, marketFile));
  assert.equal(node("stage", [out]).status, 1);
  for (const entry of staged.plugins) {
    const original = path.join(repoRoot, market.plugins.find(p => p.name === entry.name).source.path);
    const dir = path.join(out, entry.source.path);
    assert.deepEqual(fs.readdirSync(dir).sort(), [".claude-plugin", ".codex-plugin", "LICENSE", "plugin.json", "skills"]);
    const manifest = json(path.join(original, "plugin.json"));
    const { $schema, extensions, ...common } = manifest;
    assert.deepEqual(json(path.join(dir, ".codex-plugin/plugin.json")),
      { ...common, skills: "./skills/", interface: extensions["com.openai"].interface });
    assert.deepEqual(json(path.join(dir, "plugin.json")), manifest);
    assert.deepEqual(fs.readdirSync(path.join(dir, "skills")).sort(), EXPECTED_SKILLS);
    const files = walkFiles(path.join(original, "skills"));
    assert.deepEqual(walkFiles(path.join(dir, "skills")), files);
    for (const file of files) {
      assert.deepEqual(fs.readFileSync(path.join(dir, "skills", file)), fs.readFileSync(path.join(original, "skills", file)));
    }
  }
});

test("detect active language collisions, direct skill copies and invalid inventories", () => {
  const [en, tr] = market.plugins.map(({ name }) => ({ name, enabled: true, pluginId: name + "@" + market.name }));
  const check = (installed, dirs = []) => node("check", dirs, JSON.stringify({ installed }));
  assert.equal(check([en, { ...tr, enabled: false }]).status, 0);
  const both = check([en, tr]);
  assert.equal(both.status, 1);
  assert.equal(JSON.parse(both.stdout).bothLanguages, true);
  const direct = path.join(repoRoot, "skills");
  assert.equal(check([], [direct, direct]).status, 0);
  const copy = check([en], [direct]);
  assert.equal(copy.status, 1);
  assert.deepEqual(JSON.parse(copy.stdout).collisions.map(c => c.skill), EXPECTED_SKILLS);
  assert.equal(node("check", [], "{}").status, 2);
  for (const invalid of [{}, null, { ...en, enabled: "false" }, { ...en, installed: false },
    { ...en, name: " " }, { ...en, pluginId: 1 }]) {
    const result = check([invalid]);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
  }
});

const binary = process.env.ORCHESTRA_CODEX_BIN;
test("optional native Codex CLI discovers and installs each language in a clean home", { skip: !binary }, t => {
  const { tmp, out } = stage(t);
  for (const { name, source } of market.plugins) {
    const cwd = path.join(tmp, name, "project");
    const home = path.join(tmp, name, "home");
    fs.mkdirSync(cwd, { recursive: true });
    fs.mkdirSync(home);
    const proxy = "http://127.0.0.1:1";
    const env = { ...process.env, CODEX_HOME: home, HTTP_PROXY: proxy, HTTPS_PROXY: proxy, ALL_PROXY: proxy, NO_PROXY: "" };
    function plugin(...args) {
      const result = spawnSync(binary, ["plugin", ...args, "--json"], { cwd, env, encoding: "utf8", timeout: 20000, windowsHide: true });
      assert.equal(result.status, 0, result.stderr);
      return JSON.parse(result.stdout);
    }
    assert.equal(plugin("marketplace", "add", out).alreadyAdded, false);
    const list = () => plugin("list", "--marketplace", market.name, "--available");
    const initial = list();
    assert.deepEqual(initial.installed, []);
    assert.deepEqual(initial.available.map(p => p.name).sort(), market.plugins.map(p => p.name).sort());
    const result = plugin("add", name + "@" + market.name);
    const current = list();
    assert.deepEqual(current.installed.map(p => [p.name, p.enabled]), [[name, true]]);
    const inventory = node("check", [], JSON.stringify(current));
    assert.equal(inventory.status, 0, inventory.stderr);
    assert.deepEqual(JSON.parse(inventory.stdout).active, [name + "@" + market.name]);
    const original = path.join(repoRoot, source.path);
    assert.equal(result.version, json(path.join(original, "plugin.json")).version);
    const installed = path.join(result.installedPath, "skills");
    assert.deepEqual(fs.readdirSync(installed).sort(), EXPECTED_SKILLS);
    for (const skill of EXPECTED_SKILLS) {
      assert.deepEqual(fs.readFileSync(path.join(installed, skill, "SKILL.md")),
        fs.readFileSync(path.join(original, "skills", skill, "SKILL.md")));
    }
  }
});
