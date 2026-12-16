#!/usr/bin/env node
// node ui-report.mjs evidence.json. Input is an array of observations.
// Exit 0 = passed, 1 = observed failure, 2 = unverified (missing or ambiguous evidence).
import { closeSync, lstatSync, openSync, readFileSync, readSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const widths = [360, 1440];
export const states = ["empty", "loading", "error", "success"];

// Inspect the PNG container without decoding untrusted image data.
function imageId(file, width) {
  if (typeof file !== "string" || !file.endsWith(".png")) return null;
  let fd;
  try {
    const stat = lstatSync(file, { bigint: true });
    if (!stat.isFile() || stat.size < 58n) return null;
    fd = openSync(file, "r");
    const header = Buffer.alloc(24), end = Buffer.alloc(12);
    if (readSync(fd, header, 0, header.length, 0) !== header.length ||
        header.subarray(0, 16).toString("hex") !== "89504e470d0a1a0a0000000d49484452" ||
        header.readUInt32BE(16) !== width || header.readUInt32BE(20) === 0 ||
        readSync(fd, end, 0, end.length, Number(stat.size) - 12) !== end.length ||
        end.toString("hex") !== "0000000049454e44ae426082") return null;
    return stat.ino ? `${stat.dev}/${stat.ino}` : realpathSync(file);
  } catch { return null; }
  finally { if (fd !== undefined) closeSync(fd); }
}

export function report(input = []) {
  const observations = Array.isArray(input) ? input : [];
  const withImages = observations.some(row => row?.screenshot !== undefined);
  const images = new Set();
  const results = widths.flatMap(width => states.map(state => {
    const entries = observations.filter(row => row?.width === width && row?.state === state);
    const required = ["visible", "noOverflow", "focusVisible"];
    if (state === "loading" || state === "error") required.push("inputPreserved");
    const failed = required.filter(key => entries.some(row => row[key] === false));
    const missing = required.filter(key => typeof entries[0]?.[key] !== "boolean");
    if (entries.length !== 1 || typeof entries[0].evidence !== "string" || !entries[0].evidence.trim()) missing.push("evidence");
    const screenshot = entries[0]?.screenshot;
    if (withImages) {
      const id = imageId(screenshot, width);
      if (!id || images.has(id)) missing.push("screenshot");
      else images.add(id);
    }
    const status = failed.length ? "failed" : missing.length ? "unverified" : "passed";
    return { width, state, status, failed, missing, screenshot };
  }));
  const verdict = results.some(row => row.status === "failed") ? "failed"
    : results.some(row => row.status === "unverified") ? "unverified" : "passed";
  return { verdict, results };
}

export function printReport(input) {
  const summary = report(input);
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = { passed: 0, failed: 1, unverified: 2 }[summary.verdict];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let rows;
  try {
    if (process.argv.length !== 3) throw Error();
    rows = JSON.parse(readFileSync(process.argv[2], "utf8").replace(/^\uFEFF/, ""));
  } catch {
    console.error("Missing or unreadable evidence. Usage: node ui-report.mjs evidence.json");
  }
  printReport(rows);
}
