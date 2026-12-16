#!/usr/bin/env node
// Compare two flat contracts for an old client talking to a changed server.
// No requests, database access or package dependencies.
import { readFileSync } from "node:fs";

const [before, after, ...extra] = process.argv.slice(2);
if (!before || !after || extra.length) {
  console.error("Usage: node compare-contracts.mjs old.json next.json");
  process.exit(2);
}

const findings = [];
function report(result, path, reason) {
  findings.push({ result, path, reason });
}
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const hasOther = (o, keys) => Object.keys(o).some((key) => !keys.includes(key));
const identifier = /^[A-Za-z_][A-Za-z0-9_]*$/;

function read(file, label) {
  let data;
  try {
    const text = readFileSync(file, "utf8");
    let keyCount = 0;
    data = JSON.parse(text, (_, value) => {
      if (isObject(value)) keyCount += Object.keys(value).length;
      return value;
    });
    // Duplicate keys silently overwrite constraints in JSON.parse.
    const separators = text.replace(/"(?:[^"\\]|\\.)*"/g, "").match(/:/g);
    if ((separators?.length ?? 0) !== keyCount) throw new Error("duplicate keys");
  } catch {
    throw new Error(`${label}: expected a readable JSON file`);
  }
  if (!isObject(data) || !isObject(data.request) || !isObject(data.response)) {
    throw new Error(`${label}: request and response field maps are required`);
  }
  if (hasOther(data, ["request", "response", "unknownResponseFields"])) {
    report("review", label, "unsupported contract option");
  }
  if (!["ignore", "reject", undefined].includes(data.unknownResponseFields)) {
    throw new Error(`${label}: invalid unknownResponseFields`);
  }
  for (const side of ["request", "response"]) {
    for (const [name, field] of Object.entries(data[side])) {
      if (!identifier.test(name)) throw new Error(`${label}.${side}: expected simple field names`);
      const path = `${label}.${side}.${name}`;
      if (!isObject(field) || typeof field.required !== "boolean" || typeof field.type !== "string") {
        throw new Error(`${path}: expected type and boolean required`);
      }
      if (hasOther(field, ["type", "required", "enum", "renamedFrom"]) ||
          !["string", "boolean", "number", "integer"].includes(field.type)) {
        report("review", path, "unsupported field type or constraint");
      }
      if (field.enum !== undefined && (field.type !== "string" || !Array.isArray(field.enum) ||
          !field.enum.length || !field.enum.every((v) => typeof v === "string") ||
          new Set(field.enum).size !== field.enum.length)) {
        throw new Error(`${path}: expected a nonempty enum of unique strings`);
      }
      if (field.renamedFrom !== undefined &&
          (typeof field.renamedFrom !== "string" || !identifier.test(field.renamedFrom) || field.renamedFrom === name)) {
        throw new Error(`${path}: invalid renamedFrom`);
      }
    }
  }
  return data;
}

function compare(old, next, side) {
  const request = side === "request";
  const a = old[side], b = next[side];
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const path = `${side}.${name}`;
    const prev = Object.hasOwn(a, name) ? a[name] : null;
    const now = Object.hasOwn(b, name) ? b[name] : null;
    if (!now) {
      report(request || prev.required ? "breaking" : "review", path, "old field removed");
      continue;
    }
    if (now.renamedFrom && !Object.hasOwn(a, now.renamedFrom)) {
      report("review", path, "rename source missing in old contract");
      if (!prev) continue;
    } else if (now.renamedFrom && !Object.hasOwn(b, now.renamedFrom)) {
      report("breaking", path, `renamed from ${now.renamedFrom} without keeping the old field`);
      if (!prev) continue;
    }
    if (!prev) {
      if (request) report(now.required ? "breaking" : "compatible", path, now.required ? "new required input" : "new optional input");
      else {
        const policy = old.unknownResponseFields;
        report(policy === "ignore" ? "compatible" : policy === "reject" ? "breaking" : "review",
          path, `new response field, old reader policy: ${policy ?? "unknown"}`);
      }
      continue;
    }
    // Every value the sender can produce must be accepted by the receiver.
    const [sender, receiver] = request ? [prev, now] : [now, prev];
    if (sender.required !== receiver.required) {
      report(receiver.required ? "breaking" : "compatible", path,
        receiver.required ? "required field can be missing" : "presence guarantee satisfied");
    }
    if (sender.type !== receiver.type) {
      report(sender.type === "integer" && receiver.type === "number" ? "compatible" : "breaking",
        path, "field type changed");
    }
    if (receiver.enum && (!sender.enum || sender.enum.some((x) => !receiver.enum.includes(x)))) {
      report("breaking", path, request ? "an old input value is rejected" : "old reader can receive an unknown enum value");
    } else if (sender.enum && (!receiver.enum || receiver.enum.some((x) => !sender.enum.includes(x)))) {
      report("compatible", path, "sender values fit the receiver enum");
    }
  }
}

try {
  const old = read(before, "old"), next = read(after, "next");
  compare(old, next, "request");
  compare(old, next, "response");
  const result = ["breaking", "review"].find((level) => findings.some((item) => item.result === level)) ?? "compatible";
  console.log(JSON.stringify({ result, findings }, null, 2));
  process.exitCode = result === "compatible" ? 0 : 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
