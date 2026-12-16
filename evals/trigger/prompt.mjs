#!/usr/bin/env node
// Selection proxy only. Prints one batch without calling a model.
import { listing } from "../lib.mjs";
import { listingLine, options, requests } from "./profiles.mjs";

const config = options(false);
const { profile, version, lang } = config;
const skills = listing(version, lang);
const queries = requests(config);

const lines = [];
if (profile) {
  lines.push(lang === "tr"
    ? "Her istek için yalnızca listedeki en uygun skill'i seç. Hiçbiri gerekmiyorsa null yaz. Her isteği bağımsız değerlendir."
    : "Choose at most one listed skill for each request. Use null if none is needed. Evaluate each request independently.");
} else {
  lines.push("You are a coding agent. Before each task you may load at most one skill from the list below. A skill is a set of extra instructions that costs context to load, so you load one only when the request falls within what its description says it is for. For anything else you work without a skill.");
}
lines.push("", profile && lang === "tr" ? "Mevcut skill'ler" : "Available skills:");
for (const s of skills) lines.push("- " + listingLine(profile ?? "description", s));
if (!profile) {
  lines.push("");
  lines.push("For each numbered request below, decide independently which skill you would load before starting, as if it were the only message from the user. Do not carry anything over between requests.");
}
lines.push("");
for (const q of queries) lines.push(`${q.id}. ${q.q}`);
lines.push("");
if (profile) {
  lines.push(lang === "tr"
    ? "Yalnızca bir JSON nesnesi döndür. Her istek kimliğini aynen anahtar olarak kullan. Değer, skill adı veya null olmalı."
    : "Return only a JSON object. Use every request ID verbatim as a key. Each value must be a skill name or null.");
} else {
  lines.push('Reply with only a JSON object mapping each request number to a skill name or null, for example {"1": "some-skill", "2": null}. No explanation.');
}
console.log(lines.join("\n"));
