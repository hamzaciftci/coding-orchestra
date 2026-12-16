#!/usr/bin/env node
// Local change review and evidence handoff. Node 18+, Git, stdout only.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const experts = ["backend-engineering", "database-api-design", "frontend-engineering",
  "testing-qa", "security-audit", "deployment-readiness"];
const sorted = (values) => [...new Set(values)].sort();
const split = (buf) => buf.toString().split("\0").filter(Boolean);
const source = /\.(?:[cm]?[jt]sx?|mdx)$/i;
const test = /(?:^|\/)(?:__tests__|tests?|e2e|specs?)(?:\/|$)|\.(?:spec|test)\./i;
const docs = /\.(?:md|txt|rst|adoc)$/i;
const secret = /(?:^|\/)(?:\.env[^/]*|\.git|\.ssh|\.npmrc|\.netrc|id_(?:rsa|ed25519)|[^/]*(?:credential|secret|private[-_]?key|token|service[-_]?account)[^/]*|[^/]*\.(?:pem|p12|key|pfx))(?=\/|$)/i;
const safe = (file) => typeof file === "string" && !secret.test(file) &&
  !/[\\:\x00-\x1f\x7f]/.test(file) && !file.split("/").some((part) => !part || part === "." || part === "..");
const maxFile = 1024 * 1024;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

// Reject linked directories as well as symlinked files. Never read outside the root.
function regular(root, file) {
  let current = root;
  for (const part of file.split("/")) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!stat || stat.isSymbolicLink()) return null;
  }
  const stat = fs.statSync(current);
  return stat.isFile() ? stat.size : null;
}

function snapshot(root, options, evidence, warnings) {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY", "GIT_COMMON_DIR"]) delete env[key];
  const git = (args, input) => {
    try {
      return execFileSync("git", ["-c", "core.fsmonitor=false", ...args], {
        cwd: root, input, stdio: ["pipe", "pipe", "pipe"], maxBuffer: 48 * 1024 * 1024,
        env,
      });
    } catch {
      throw new Error("Git " + args[0] + " failed. Check the repository root and local revisions.");
    }
  };
  check(!git(["rev-parse", "--show-prefix"]).toString().trim(), "Pass the repository root.");
  const resolve = (ref) => git(["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"]).toString().trim();
  const base = resolve(options.base ?? "HEAD");
  const head = options.head === undefined ? null : resolve(options.head);
  const tracked = split(git(["diff", "--no-ext-diff", "--no-textconv", "--no-renames", "--name-only", "-z",
    base, ...(head ? [head] : []), "--"]));
  const untracked = head ? [] : split(git(["ls-files", "-z", "--others", "--exclude-standard"]));
  const names = sorted([...tracked, ...untracked]);
  const changed = names.filter(safe);
  if (changed.length < names.length) warnings.add("Sensitive or unsupported paths omitted. Review scope separately.");
  const scope = { base, head: head ?? "WORKTREE", includesUntracked: !head };
  const inspect = changed.some((f) => source.test(f));
  const files = new Map();
  if (!inspect && !evidence.size) return { scope, changed, files };

  // Batch Git object reads so a historical review never consults today's source files.
  const entries = new Map();
  if (head) {
    for (const line of split(git(["ls-tree", "-rlz", head]))) {
      const m = /^100\d{3} blob ([0-9a-f]+)\s+(\d+)\t(.+)$/.exec(line);
      if (m) entries.set(m[3], { oid: m[1], size: Number(m[2]) });
    }
  } else {
    for (const file of [...split(git(["ls-files", "-z", "--cached"])), ...untracked]) entries.set(file, {});
  }
  const batch = [];
  let bytes = 0;
  const candidates = new Set([...evidence, ...changed, ...entries.keys()]);
  for (const file of candidates) {
    if (!safe(file) || !entries.has(file) || !(evidence.has(file) || (inspect && source.test(file)))) continue;
    const entry = entries.get(file);
    const size = head ? entry.size : regular(root, file);
    if (size === null || size > maxFile || bytes + size > 32 * maxFile) {
      warnings.add("Missing, linked or oversized files skipped. Coverage is partial.");
      continue;
    }
    bytes += size;
    if (head) batch.push([file, entry.oid]);
    else files.set(file, fs.readFileSync(path.join(root, file)));
  }
  if (batch.length) {
    const data = git(["cat-file", "--batch"], batch.map(([, oid]) => oid + "\n").join(""));
    let offset = 0;
    for (const [file, oid] of batch) {
      const end = data.indexOf(10, offset);
      const size = entries.get(file).size;
      check(end >= 0 && data.toString("ascii", offset, end) === oid + " blob " + size, "Missing Git blob.");
      files.set(file, data.subarray(end + 1, end + 1 + size));
      offset = end + 2 + size;
    }
  }
  return { scope, changed, files };
}

function endpoint(file) {
  const app = /(?:^|\/)app\/(api\/.+)\/route\.[^/]+$/.exec(file);
  const pages = /(?:^|\/)pages\/(api\/.+)\.[^/]+$/.exec(file);
  const route = app?.[1] ?? pages?.[1]?.replace(/\/index$/, "");
  return route && "/" + route.replace(/\/\([^)]+\)/g, "").split("/[")[0];
}

function impact({ changed, files }, warnings) {
  const forward = new Map();
  const consumers = new Map();
  const clients = new Set();
  const api = new Map();
  const relevant = new Set(changed.filter((f) => !docs.test(f)));
  const direct = new Set(changed);
  const all = new Set([...files.keys(), ...changed]);
  const extensions = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"];
  function edge(from, to) {
    if (!forward.has(from)) forward.set(from, new Set());
    if (!consumers.has(to)) consumers.set(to, new Set());
    forward.get(from).add(to);
    consumers.get(to).add(from);
  }
  for (const file of all) {
    const route = endpoint(file);
    if (!route) continue;
    if (!api.has(route)) api.set(route, []);
    api.get(route).push(file);
  }
  const unresolved = new Set();
  if ([...relevant].some((file) => source.test(file))) {
    for (const [file, bytes] of files) {
      if (!source.test(file)) continue;
      const text = bytes.toString();
      for (const [, spec] of text.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?|require\s*\(\s*)["']((?:\.{1,2}\/|@\/)[^"'\n]+)["']/g)) {
        const roots = spec.startsWith("@/") ? [spec.slice(2), "src/" + spec.slice(2)] : [path.posix.join(path.posix.dirname(file), spec)];
        const target = roots.flatMap((r) => [r, r.replace(/\.[cm]?js$/, ""), r + "/index"])
          .flatMap((r) => extensions.map((ext) => r + ext)).find((candidate) => all.has(candidate));
        if (target) edge(file, target);
        else unresolved.add(file);
      }
      for (const [, literal] of text.matchAll(/["'`](\/api\/[\w./-]+)/g)) {
        let route = literal.replace(/\/$/, "");
        while (route.startsWith("/api/") && !api.has(route)) route = route.slice(0, route.lastIndexOf("/"));
        if (!api.has(route)) continue;
        for (const target of api.get(route)) edge(file, target);
        if (!test.test(file) && !endpoint(file)) clients.add(file);
      }
    }
    warnings.add("Static hints only. Check dynamic URLs, custom aliases, generated code and external consumers.");
  }
  // Traverse dependents, then collect their direct dependencies without fanning out to unrelated siblings.
  for (const file of relevant) for (const user of consumers.get(file) ?? []) relevant.add(user);
  const dependencies = new Set();
  const specialists = new Set();
  for (const file of relevant) {
    for (const dep of forward.get(file) ?? []) dependencies.add(dep);
    if (!direct.has(file)) dependencies.add(file);
    if (unresolved.has(file)) warnings.add("Some local imports could not be resolved.");
    if (test.test(file)) { specialists.add("testing-qa"); continue; }
    if (source.test(file) || /\.(sql|prisma)$/i.test(file)) specialists.add("testing-qa");
    if (endpoint(file) || /(?:^|\/)(?:server|actions|backend|api)\//.test(file)) specialists.add("backend-engineering");
    if (endpoint(file) || /(?:schema|migration|contracts?\/|\.(?:sql|prisma)$)/i.test(file)) specialists.add("database-api-design");
    if (clients.has(file) || /\.(?:[jt]sx|css|mdx)$/i.test(file)) specialists.add("frontend-engineering");
    if (/(?:auth|session|webhook|payment|permissions|middleware)/i.test(file)) specialists.add("security-audit");
    if (/(?:migration|vercel\.json|Dockerfile|next\.config|package\.json|\.github\/workflows)/i.test(file)) specialists.add("deployment-readiness");
  }
  const tests = sorted([...relevant].filter((f) => test.test(f) && files.has(f)));
  if (specialists.has("testing-qa") && !tests.length) warnings.add("No linked tests found. Check the project's test layout.");
  const linkedClients = sorted([...clients].filter((f) => relevant.has(f)));
  if ([...relevant].some(endpoint) && !linkedClients.length) warnings.add("No literal client found for the affected API.");
  if (relevant.size && !specialists.size) warnings.add("Unclassified changes need manual review.");
  return { dependencies: sorted(dependencies).filter((f) => !direct.has(f)), clients: linkedClients,
    tests, specialists: sorted(specialists) };
}

function readReport(file) {
  if (file === undefined) return [];
  const abs = path.resolve(file);
  check(/\.json$/i.test(abs) && !secret.test(abs.replaceAll("\\", "/")) &&
    !secret.test(fs.realpathSync(abs).replaceAll("\\", "/")) &&
    !fs.lstatSync(abs).isSymbolicLink() && fs.statSync(abs).isFile() && fs.statSync(abs).size <= 4 * maxFile,
    "Expected a regular, non-sensitive JSON file.");
  let data;
  try { data = JSON.parse(fs.readFileSync(abs, "utf8")); }
  catch { throw new Error("Invalid JSON input."); }
  check(data?.schemaVersion === 1 && Array.isArray(data.findings), "Expected schemaVersion 1 and a findings array.");
  return data.findings;
}

// Stable issue IDs come from reviewers. Only allowlisted fields enter the handoff.
function collect(previous, incoming) {
  const groups = new Map();
  for (const [items, old] of [[previous, true], [incoming, false]]) {
    for (const item of items) {
      check(typeof item?.id === "string" && /^[a-z0-9][a-z0-9.-]{0,79}$/.test(item.id), "Invalid finding ID.");
      const names = old ? item.specialists : [item.specialist];
      const paths = old ? item.evidence : item.files;
      check(Array.isArray(names) && names.length && names.every((n) => experts.includes(n)), "Unknown specialist.");
      const allowed = old ? ["verified", "open", "needs-verification"] : ["verified", "open"];
      check(Array.isArray(paths) && paths.length && allowed.includes(item.status),
        "Expected evidence files and a valid status.");
      const group = groups.get(item.id) ?? { id: item.id, specialists: new Set(), old: new Map(), fresh: new Map() };
      for (const name of names) group.specialists.add(name);
      for (const entry of paths) {
        const file = old ? entry?.file : entry;
        check(safe(file), "Unsafe or sensitive evidence path.");
        if (old) {
          check(!group.old.has(file) && (entry.sha256 === null ||
            (typeof entry.sha256 === "string" && /^[a-f0-9]{64}$/.test(entry.sha256))), "Invalid prior evidence.");
          group.old.set(file, { status: item.status, hash: entry.sha256 });
        } else {
          group.fresh.set(file, group.fresh.get(file) === "open" ? "open" : item.status);
        }
      }
      groups.set(item.id, group);
    }
  }
  return [...groups.values()].sort((a, b) => a.id.localeCompare(b.id));
}

const pathsFor = (group) => sorted([...group.old.keys(), ...group.fresh.keys()]);
function compare(groups, files) {
  return groups.map((group) => {
    const states = new Set();
    const evidence = pathsFor(group).map((file) => {
      const bytes = files.get(file);
      const sha256 = bytes ? createHash("sha256").update(bytes).digest("hex") : null;
      const prior = group.old.get(file);
      const status = group.fresh.get(file) ?? (prior.hash === sha256 ? prior.status : "needs-verification");
      states.add(sha256 ? status : "needs-verification");
      return { file, sha256 };
    });
    const status = states.has("needs-verification") ? "needs-verification" : states.has("open") ? "open" : "verified";
    return { id: group.id, specialists: sorted(group.specialists), status, evidence };
  });
}

function markdown(report) {
  const lines = ["# Change review", "", "Base `" + report.scope.base + "` → `" + report.scope.head + "`",
    report.scope.includesUntracked ? "Includes staged, unstaged and non-ignored untracked files." : "Committed trees only."];
  const code = (s) => "`" + s.replaceAll("`", "%60") + "`";
  for (const section of ["changed", "dependencies", "clients", "tests", "specialists", "uncertainties"]) {
    const items = report[section];
    lines.push("", "## " + section[0].toUpperCase() + section.slice(1), "");
    lines.push(...(items.length ? items.map((item) => "- " + (section === "uncertainties" ? item : code(item))) : ["None."]));
  }
  lines.push("", "## Findings", "");
  if (!report.findings.length) lines.push("None supplied.");
  for (const item of report.findings) {
    lines.push("- " + code(item.id) + " **" + item.status + "** (" + item.specialists.join(", ") + ")");
    for (const e of item.evidence) lines.push("  - " + code(e.file) + " " + code(e.sha256 ?? "unavailable"));
  }
  return lines.join("\n");
}

try {
  const arg = { type: "string" };
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    base: arg, head: arg, previous: arg, findings: arg, json: { type: "boolean" },
  } });
  check(positionals.length === 1, "Usage: node delivery.mjs <repo> [--base rev] [--head rev] [--previous report.json] [--findings input.json] [--json]");
  const groups = collect(readReport(values.previous), readReport(values.findings));
  const warnings = new Set();
  const snap = snapshot(fs.realpathSync(positionals[0]), values, new Set(groups.flatMap(pathsFor)), warnings);
  const report = { schemaVersion: 1, scope: snap.scope, changed: snap.changed, ...impact(snap, warnings),
    uncertainties: sorted(warnings), findings: compare(groups, snap.files) };
  console.log(values.json ? JSON.stringify(report, null, 2) : markdown(report));
} catch (error) {
  console.error(error.code ? "Invalid arguments or unreadable local input." : error.message);
  process.exitCode = 2;
}
