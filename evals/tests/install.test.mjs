import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = fileURLToPath(new URL("../../", import.meta.url));
const windows = process.platform === "win32";
const gitBash = path.join(process.env.ProgramFiles || "C:\\Program Files", "Git", "bin", "bash.exe");
const shells = [
  [windows ? gitBash : "bash", "install.sh"],
  ["pwsh", "install.ps1"],
  ...(windows ? [["powershell.exe", "install.ps1"]] : []),
];
const skill = "testing-qa";
const selected = ["--agent", "codex", "--skill", skill];
const source = (tr = false) => path.join(root, tr ? "locales/tr/skills" : "skills", skill);
const contents = dir => fs.readFileSync(path.join(dir, "SKILL.md"), "utf8");
const git = (...args) => spawnSync("git", args, { cwd: root });

function sandbox(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestra [ç] "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  return dir;
}

for (const [exe, script] of shells) {
  const bash = script.endsWith(".sh");
  const prefix = bash ? [] : ["-NoProfile", "-NonInteractive", "-File"];
  const available = spawnSync(exe, bash ? ["--version"] : ["-NoProfile", "-Command", "exit 0"]).status === 0;
  const required = process.env.GITHUB_ACTIONS === "true" && (bash || windows);

  function run(dir, args, status = 0, repo = root) {
    // Run from the sandbox, with an explicit project path. Never install into HOME.
    const flags = ["--dir", dir, ...args].map(arg => !bash && arg.startsWith("--")
      ? "-" + arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase()) : arg);
    const result = spawnSync(exe, [...prefix, path.join(repo, script), ...flags], {
      cwd: dir, encoding: "utf8", timeout: 90000,
    });
    assert.equal(result.status, status, [exe, ...args, result.error, result.stdout, result.stderr].join("\n"));
    return result.stdout;
  }

  test(path.basename(exe) + " installer", { skip: !available && !required }, async t => {
    assert.ok(available, "Required installer shell unavailable: " + exe);
    const dir = sandbox(t);
    const agent = path.join(dir, ".agents");
    const skills = path.join(agent, "skills");
    const dest = path.join(skills, skill);

    await t.test("dry run and invalid flags leave no files", () => {
      run(dir, [...selected, "--tr", "--dry-run"]);
      run(dir, ["--skill", "testing-*"], 1);
      run(dir, ["--tr", "--lang", "en"], 1);
      run(dir, ["--project"], 1);
      assert.deepEqual(fs.readdirSync(dir), []);
    });

    await t.test("literal path, selected install, language switch and idempotence", () => {
      run(dir, selected);
      assert.deepEqual(fs.readdirSync(dir), [".agents"]);
      assert.deepEqual(fs.readdirSync(skills), [skill]);
      assert.equal(contents(dest), contents(source()));
      run(dir, [...selected, "--tr"]);
      assert.equal(contents(dest), contents(source(true)));
      assert.match(run(dir, [...selected, "--tr"]), /unchanged/);
    });

    await t.test("local additions and false markers are protected, force keeps a backup", () => {
      fs.writeFileSync(path.join(dest, "mine.md"), "local");
      run(dir, selected, 2);
      const foreign = "trigger: /testing-qa\n  source: coding-orchestra-fork\n";
      fs.writeFileSync(path.join(dest, "SKILL.md"), foreign);
      run(dir, selected, 2);
      assert.equal(contents(dest), foreign);
      run(dir, [...selected, "--force"]);
      assert.equal(contents(dest), contents(source()));
      const backup = fs.readdirSync(agent).find(name => name.startsWith(".coding-orchestra."));
      assert.ok(backup);
      assert.equal(contents(path.join(agent, backup, "old")), foreign);
    });

    await t.test("activation failure after moving original restores it", () => {
      // Inject a failure in an isolated copy, with no failure flag in the real installer.
      const copy = sandbox(t);
      for (const subtree of ["skills", "locales", "installer"]) {
        fs.cpSync(path.join(root, subtree), path.join(copy, subtree), { recursive: true });
      }
      const text = fs.readFileSync(path.join(root, script), "utf8");
      const activate = bash ? 'mv "$stage/new" "$dest"' : "[IO.Directory]::Move($new, $Dest)";
      assert.ok(text.includes(activate));
      fs.writeFileSync(path.join(copy, script), text.replace(activate,
        bash ? 'echo "injected failure" >&2; exit 1' : 'throw "injected failure"'));
      const before = fs.readdirSync(agent);
      const result = run(dir, [...selected, "--tr"], 1, copy);
      assert.match(result, /install testing-qa/);
      assert.equal(contents(dest), contents(source()));
      assert.deepEqual(fs.readdirSync(agent), before);
    });

    await t.test("reject linked targets even with force", () => {
      const elsewhere = sandbox(t);
      fs.symlinkSync(elsewhere, path.join(dir, ".claude"), windows ? "junction" : "dir");
      run(dir, ["--skill", skill, "--force"], 1);
      assert.deepEqual(fs.readdirSync(elsewhere), []);
    });

    await t.test("upgrade a v2.0.0 skill without force", t => {
      const prefix = "skills/" + skill + "/";
      const listing = git("ls-tree", "-r", "--name-only", "v2.0.0", "--", prefix);
      if (listing.status !== 0) return t.skip("v2.0.0 tag unavailable");
      fs.rmSync(dest, { recursive: true });
      for (const file of listing.stdout.toString().trim().split("\n")) {
        const bytes = git("show", "v2.0.0:" + file);
        assert.equal(bytes.status, 0);
        const local = path.join(dest, file.slice(prefix.length));
        fs.mkdirSync(path.dirname(local), { recursive: true });
        fs.writeFileSync(local, bytes.stdout);
      }
      run(dir, selected);
      assert.equal(contents(dest), contents(source()));
    });

    await t.test("only unmodified v1 releases are pruned, even with force", t => {
      const retired = path.join(skills, "general-coding");
      const old = git("show", "v1.1.0:skills/general-coding/SKILL.md");
      if (old.status !== 0) return t.skip("v1.1.0 tag unavailable");
      fs.mkdirSync(retired);
      fs.writeFileSync(path.join(retired, "SKILL.md"), old.stdout);
      const custom = path.join(retired, "custom.md");
      fs.writeFileSync(custom, "keep me");
      run(dir, [...selected, "--prune-legacy", "--force"], 2);
      assert.equal(fs.readFileSync(custom, "utf8"), "keep me");
      fs.unlinkSync(custom);
      run(dir, [...selected, "--prune-legacy"]);
      assert.ok(!fs.existsSync(retired));
    });
  });
}
