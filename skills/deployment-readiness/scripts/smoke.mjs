#!/usr/bin/env node
// Same-origin GETs only, Node 18+. Status-only calls do not read response bodies.
// Git Bash rewrites leading slashes. Pass login instead of /login there.
import { readFileSync } from "node:fs";

const USAGE = "usage: node smoke.mjs <base-url> [path[=status] ...] [--config file.json] [--timeout ms] [--json]";
const SECURITY_HEADERS = [
  "content-security-policy", "strict-transport-security", "x-content-type-options",
  "x-frame-options", "referrer-policy", "permissions-policy",
];
const MAX_BODY = 1024 * 1024;
const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
const field = x => typeof x === "string" && /^[\w-]+(?:\.[\w-]+)*$/.test(x);

function sameOrigin(url, base) {
  return url.origin === base.origin && !url.username && !url.password;
}

function validate(check, base) {
  if (!object(check) || Object.keys(check).some(key => !["path", "status", "contentType", "required", "json"].includes(key))) {
    throw Error("Invalid check");
  }
  const { path, status, contentType, required, json } = check;
  if (typeof path !== "string" || /[\\\x00-\x1f]|^\/\/|^[a-z][a-z\d+.-]*:/i.test(path)) throw Error("Invalid path");
  const url = new URL(path.startsWith("/") ? path : "/" + path, base);
  if (!sameOrigin(url, base)) throw Error("Unexpected origin");
  if (status !== undefined && !(Number.isInteger(status) && status >= 100 && status <= 599)) throw Error("Invalid status");
  if (contentType !== undefined && !(typeof contentType === "string" && /^[\w.+-]+\/[\w.+-]+$/.test(contentType))) throw Error("Invalid type");
  if (required !== undefined && !(Array.isArray(required) && required.length && required.every(field))) throw Error("Invalid fields");
  if (json !== undefined && !(object(json) && Object.keys(json).length && Object.entries(json).every(([key, value]) =>
    field(key) && (value === null || ["string", "number", "boolean"].includes(typeof value))))) throw Error("Invalid JSON checks");
  return { ...check, url, path: url.pathname };
}

function parse(args) {
  const paths = [];
  let config, asJson = false, timeout = 10000;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--timeout") timeout = Number(args[++i]);
    else if (arg === "--json") asJson = true;
    else if (arg === "--config" && !config) config = JSON.parse(readFileSync(args[++i], "utf8"));
    else if (arg.startsWith("--")) throw Error("Unknown option");
    else paths.push(arg);
  }
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 2147483647) throw Error("Invalid timeout");
  const base = paths.shift();
  const origin = new URL(base);
  if (!/^https?:\/\//i.test(base) || origin.username || origin.password) throw Error("Invalid base");
  if (config !== undefined && !(object(config) && Object.keys(config).length === 1 && Array.isArray(config.checks) && config.checks.length)) {
    throw Error("Invalid config");
  }
  const checks = paths.map(path => {
    const match = path.match(/^(.*)=(\d{3})$/);
    return match ? { path: match[1], status: Number(match[2]) } : { path };
  });
  if (config) checks.push(...config.checks);
  if (!checks.length) checks.push({ path: "/" });
  // Validate the full plan before making even the first request.
  return { base: origin.origin, asJson, timeout, checks: checks.map(check => validate(check, origin)) };
}

async function checkJson(response, check) {
  if (!response.body) return "missing JSON body";
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BODY) return "JSON exceeds 1 MiB";
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { return "invalid JSON"; } // Parser messages may contain response fragments.
  const expected = check.json ?? {};
  for (const key of [...(check.required ?? []), ...Object.keys(expected)]) {
    let value = data;
    for (const part of key.split(".")) {
      if (value === null || typeof value !== "object" || !Object.hasOwn(value, part)) return "missing JSON field";
      value = value[part];
    }
    if (Object.hasOwn(expected, key) && expected[key] !== value) return "JSON value mismatch";
  }
}

async function inspect(response, check, result) {
  const location = response.headers.get("location");
  if (location) {
    let next;
    try { next = new URL(location, check.url); } catch { return "invalid redirect"; }
    if (!sameOrigin(next, check.url)) return "unexpected redirect origin";
    result.location = next.pathname; // Never echo query parameters or fragments from Location.
  }
  if (check.status ? response.status !== check.status : !response.ok) return "unexpected status";
  const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (check.contentType && type !== check.contentType.toLowerCase()) return "content type mismatch";
  if (check.required || check.json) return checkJson(response, check);
}

async function main(args) {
  let plan;
  try { plan = parse(args); }
  catch {
    console.error(USAGE + "\nCheck flags, JSON and same-origin paths. In Git Bash omit the leading slash.");
    return 2;
  }
  const { base, asJson, timeout, checks } = plan;
  const results = [];
  let securityHeaders = null, securityHeadersPath = null;
  for (const check of checks) {
    const started = Date.now();
    const result = { path: check.path, status: null, location: null, ok: false };
    const signal = AbortSignal.timeout(timeout);
    let response;
    try {
      response = await fetch(check.url, { redirect: "manual", signal });
      result.status = response.status;
      if (!securityHeaders) {
        securityHeadersPath = check.path;
        securityHeaders = Object.fromEntries(SECURITY_HEADERS.map(h => [h, response.headers.has(h)]));
        if (/frame-ancestors/.test(response.headers.get("content-security-policy"))) securityHeaders["x-frame-options"] = true;
      }
      result.error = await inspect(response, check, result);
      result.ok = !result.error;
    } catch {
      result.error = signal.aborted ? `timeout after ${timeout}ms` : "request failed";
    } finally {
      await response?.body?.cancel().catch(() => {});
    }
    results.push({ ...result, ms: Date.now() - started });
  }

  const failed = results.filter(r => !r.ok).length;
  if (asJson) {
    console.log(JSON.stringify({ base, results, securityHeaders, securityHeadersPath, failed }, null, 2));
  } else {
    console.log(`Smoke check — ${base}`);
    for (const r of results) {
      const detail = r.error ?? (r.location ? "-> " + r.location : "");
      console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.path.padEnd(28)} ${r.status ?? "-"} ${detail}  (${r.ms}ms)`);
    }
    if (securityHeaders) {
      const missing = Object.keys(securityHeaders).filter(h => !securityHeaders[h]);
      console.log(`Security headers on ${securityHeadersPath}: ${missing.length ? "missing " + missing.join(", ") : "all present"}`);
    }
    console.log(failed ? `${failed} of ${results.length} checks failed` : `All ${results.length} checks passed`);
  }
  return failed ? 1 : 0;
}

process.exitCode = await main(process.argv.slice(2));
