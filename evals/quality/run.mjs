#!/usr/bin/env node
// Emit JSON Lines. Planning never starts an agent CLI, including --version.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { repoRoot } from "../lib.mjs";
import { tasks, formatPrompt } from "./tasks.mjs";
import { grade, validate } from "./check.mjs";

const emit = row => console.log(JSON.stringify(row));
const requireThat = (ok, message) => { if (!ok) throw new Error(message); };
const string = { type: "string" }, boolean = { type: "boolean" };
function options(args) {
  const { values: v } = parseArgs({ args, options: {
    agent: string, model: string, lang: string, split: string, task: string,
    baseline: string, runs: string, enable: boolean, "max-calls": string, mock: boolean,
  } });
  const agent = v.agent ?? "codex", lang = v.lang ?? "en", baseline = v.baseline ?? "v2.0.0";
  const split = v.split ?? "validation";
  requireThat(["claude", "codex"].includes(agent), "Expected --agent claude or codex");
  requireThat(["en", "tr", "both"].includes(lang), "Expected --lang en, tr or both");
  requireThat(["none", "v2.0.0"].includes(baseline), "Expected --baseline none or v2.0.0");
  requireThat(["development", "validation", "all"].includes(split), "Invalid split");
  requireThat(!(v.task && v.split), "Choose --task or --split");
  const selected = tasks.filter(t => v.task ? t.id === v.task : split === "all" || t.split === split);
  requireThat(selected.length, "Unknown task");
  const runs = Number(v.runs ?? 3);
  requireThat(Number.isSafeInteger(runs) && runs >= 3 && runs <= 100, "Expected 3 to 100 repetitions");
  const languages = lang === "both" ? ["en", "tr"] : [lang];
  const count = selected.length * languages.length * 2 * runs;
  const model = v.model ?? (v.mock ? "mock-v1" : null);
  if (model !== null) requireThat(/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,127}$/.test(model), "Invalid model identifier");
  const max = v["max-calls"] === undefined ? null : Number(v["max-calls"]);
  return { agent, model, mock: Boolean(v.mock), enabled: Boolean(v.enable), max, baseline, languages, runs, count, selected };
}

function git(...args) {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0" } });
}

function bundle(condition, commit, lang, task) {
  if (condition === "none") return null;
  const root = lang === "tr" ? "locales/tr/" : "";
  const body = git("show", `${commit}:${root}skills/${task.skill}/SKILL.md`);
  const manifest = JSON.parse(git("show", `${commit}:${root}.claude-plugin/plugin.json`));
  requireThat(body.includes(`\nname: ${task.skill}\n`) && manifest.name === (lang === "tr" ? "coding-orchestra-tr" : "coding-orchestra"),
    "Unexpected skill or plugin metadata");
  return { body, manifest };
}

function environment(root, agent, mock) {
  // A fresh home and an allowlist prevent inheriting user projects, tools and ambient instructions.
  const env = { HOME: root, USERPROFILE: root, CODEX_HOME: path.join(root, ".codex"),
    CLAUDE_CONFIG_DIR: path.join(root, ".claude"), APPDATA: root, LOCALAPPDATA: root,
    XDG_CONFIG_HOME: root, XDG_CACHE_HOME: root, TMP: root, TEMP: root, TMPDIR: root,
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
  for (const key of ["PATH", "PATHEXT", "SystemRoot", "COMSPEC", "WINDIR", "LANG"]) {
    if (process.env[key]) env[key] = process.env[key];
  }
  if (!mock) {
    const key = agent === "codex" ? "CODEX_API_KEY" : "ANTHROPIC_API_KEY";
    requireThat(process.env[key], `Missing ${key} for an isolated CLI`);
    env[key] = process.env[key];
  }
  return env;
}

function trial(opts, task, lang, pack) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "orchestra-quality-"));
  try {
    const cwd = path.join(root, "task");
    fs.mkdirSync(cwd);
    const env = environment(root, opts.agent, opts.mock);
    const mockFile = fileURLToPath(new URL("./mock.mjs", import.meta.url));
    function invoke(args, input) {
      const native = opts.agent === "codex" ? process.env.ORCHESTRA_CODEX_BIN : process.env.ORCHESTRA_CLAUDE_BIN;
      if (!opts.mock && native) requireThat(path.isAbsolute(native) && (process.platform !== "win32" || /\.exe$/i.test(native)),
        "Use an absolute native CLI path");
      const command = opts.mock ? process.execPath : native || opts.agent;
      const argv = opts.mock ? [mockFile, opts.agent, ...args] : args;
      const child = spawnSync(command, argv, { cwd, env, input, encoding: "utf8", shell: false,
        timeout: input ? 120000 : 10000, maxBuffer: 4 * 1024 * 1024, windowsHide: true });
      requireThat(!child.error && child.status === 0, input ? "CLI invocation failed" : "CLI version unavailable");
      return child.stdout;
    }
    if (!opts.cliVersion) {
      const version = invoke(["--version"]).trim();
      requireThat(version.length <= 100 && /^[\w .()+-]*\d+\.\d+\.\d+[\w .()+-]*$/.test(version), "Invalid CLI version");
      opts.cliVersion = version;
    }
    const claude = opts.agent === "claude";
    const args = claude
      ? ["-p", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--no-session-persistence",
        "--max-turns", "2", "--tools", pack ? "Skill" : "", "--model", opts.model]
      : ["exec", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only", "--json", "--model", opts.model, "-"];
    let prefix = "";
    const pluginSkill = pack && `${pack.manifest.name}:${task.skill}`;
    if (pack && claude) {
      const dir = path.join(root, "plugin");
      fs.mkdirSync(path.join(dir, ".claude-plugin"), { recursive: true });
      fs.mkdirSync(path.join(dir, "skills", task.skill), { recursive: true });
      fs.writeFileSync(path.join(dir, ".claude-plugin", "plugin.json"), JSON.stringify(pack.manifest));
      fs.writeFileSync(path.join(dir, "skills", task.skill, "SKILL.md"), pack.body);
      args.push("--plugin-dir", dir, "--allowedTools", "Skill");
      prefix = `Use the Skill tool once to load ${pluginSkill}.\n`;
    } else if (pack) {
      prefix = `Selected skill instructions:\n${pack.body}\n`;
    }
    const prompt = prefix + formatPrompt(task, lang);
    const stdout = invoke(args, prompt);
    let events;
    try { events = stdout.trim().split(/\r?\n/).map(line => JSON.parse(line)); }
    catch { throw new Error("Invalid CLI event stream"); }
    const last = events.at(-1);
    const messages = events.filter(e => e.type === "assistant").flatMap(e => e.message?.content ?? []);
    if (claude) {
      requireThat(last?.type === "result" && !last.is_error && last.subtype === "success", "Claude result unavailable");
      const tools = messages.filter(m => m.type === "tool_use");
      requireThat(pack ? tools.length === 1 && tools[0].name === "Skill" && tools[0].input?.skill === pluginSkill
        && events.some(e => e.type === "user" && e.message?.content?.some?.(m =>
          m.type === "tool_result" && !m.is_error && m.tool_use_id === tools[0].id))
        : tools.length === 0, "Claude skill invocation unverified");
    } else {
      requireThat(last?.type === "turn.completed" && !events.some(e => e.type === "turn.failed" || e.type === "error" ||
        ["command_execution", "file_change", "mcp_tool_call", "web_search"].includes(e.item?.type)), "Codex turn unverified");
    }
    const usage = last.usage;
    requireThat([usage?.input_tokens, usage?.output_tokens].every(n => Number.isSafeInteger(n) && n >= 0)
      && usage.output_tokens > 0, "Token usage unavailable");
    const answer = claude ? last.result : events.filter(e => e.type === "item.completed" && e.item?.type === "agent_message").at(-1)?.item.text;
    return { ...grade(task, answer), usage: { input: usage.input_tokens, output: usage.output_tokens } };
  } finally {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
}

function run(opts) {
  const { enabled, mock, agent, model, selected, baseline, languages, runs, count, max } = opts;
  const conditions = [baseline, "candidate"];
  const commits = { candidate: git("rev-parse", "--verify", "HEAD^{commit}").trim(), none: null };
  if (baseline !== "none") commits[baseline] = git("rev-parse", "--verify", "v2.0.0^{commit}").trim();
  emit({ type: "plan", mock, enabled, agent, model, conditions, commits, languages, runs,
    tasks: selected.map(t => t.id), plannedCalls: count, maxCalls: max });
  if (!enabled) return;
  requireThat(model && Number.isSafeInteger(max) && max >= count, "Set --model and an explicit --max-calls covering the plan");
  const totals = Object.fromEntries(conditions.map(c => [c, { passed: 0, failed: 0, unmeasured: 0 }]));
  let attempted = 0;
  outer: for (const task of selected) for (const lang of languages) {
    const packs = Object.fromEntries(conditions.map(c => [c, bundle(c, commits[c], lang, task)]));
    for (let i = 1; i <= runs; i++) for (const condition of i % 2 ? conditions : [...conditions].reverse()) {
      const start = performance.now();
      let outcome;
      attempted++;
      try {
        outcome = trial(opts, task, lang, packs[condition]);
      } catch (error) {
        outcome = { status: "unmeasured", reason: error.code ? "Local CLI setup failed" : error.message };
      }
      totals[condition][outcome.status]++;
      emit({ type: "trial", mock, agent, model, cliVersion: opts.cliVersion ?? null, condition, commit: commits[condition],
        task: task.id, split: task.split, skill: task.skill, lang, repetition: i,
        durationMs: Math.round(performance.now() - start), usage: null, ...outcome });
      if (outcome.status === "unmeasured") break outer;
    }
  }
  const incomplete = attempted !== count || Object.values(totals).some(t => t.unmeasured);
  const failed = Object.values(totals).some(t => t.failed);
  emit({ type: "summary", mock, attempted, plannedCalls: count, totals,
    status: incomplete ? "incomplete" : mock ? "simulation" : failed ? "failures" : "complete" });
  process.exitCode = incomplete ? 2 : failed ? 1 : 0;
}

try {
  validate();
  run(options(process.argv.slice(2)));
} catch (error) {
  console.error(error.code || error.status ? "Invalid options or unavailable local revision." : error.message);
  process.exitCode = 2;
}
