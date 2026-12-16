import fs from "node:fs";
import path from "node:path";
import { EXPECTED_SKILLS, SKILL_ROOTS, estTokens, listSkills, parseFrontmatter, repoRoot } from "./lib.mjs";
import { listingLine } from "./trigger/profiles.mjs";

export function currentCosts(lang) {
  const tok = (text) => estTokens(text, lang);
  const names = listSkills(SKILL_ROOTS[lang]);
  if (names.join() !== EXPECTED_SKILLS.join()) throw Error("Unexpected skill inventory for " + lang);
  return Object.fromEntries(names.map((name) => {
    const dir = path.join(repoRoot, SKILL_ROOTS[lang], name);
    const { data, body } = parseFrontmatter(fs.readFileSync(path.join(dir, "SKILL.md"), "utf8"));
    const refDir = path.join(dir, "references");
    const refs = fs.existsSync(refDir) ? fs.readdirSync(refDir).map(file => tok(fs.readFileSync(path.join(refDir, file), "utf8"))) : [];
    return [name, {
      description: tok(listingLine("description", data)),
      codex: tok(listingLine("codex", data)),
      body: tok(body),
      references: refs.reduce((sum, n) => sum + n, 0),
    }];
  }));
}

const start = "<!-- context-cost:start -->";
const end = "<!-- context-cost:end -->";
export function table(lang) {
  const en = currentCosts("en"), tr = currentCosts("tr");
  const rows = [
    start,
    lang === "tr"
      ? "Her hücre **İngilizce / Türkçe** tahmini token sayısını gösterir. İki liste sütunu alternatif senaryolardır. Codex için örnek bir proje yolu kullanılır. Referanslar yalnızca gerektiğinde yüklenir."
      : "Cells show estimated tokens in **English / Turkish**. The two listing columns model separate scenarios. The Codex estimate uses a sample project path. References load on demand.",
    "",
    lang === "tr"
      ? "| Skill | Ad + açıklama | Codex (ad + konum) | Gövde | Tüm referanslar |"
      : "| Skill | Name + description | Codex (name + path) | Body | All references |",
    "|---|---:|---:|---:|---:|",
  ];
  for (const name of [...EXPECTED_SKILLS, null]) {
    const label = name ? "`" + name + "`" : lang === "tr" ? "**Toplam**" : "**Total**";
    const cells = ["description", "codex", "body", "references"].map((key) =>
      [en, tr].map(set => name ? set[name][key] : Object.values(set).reduce((sum, row) => sum + row[key], 0)).join(" / "));
    rows.push("| " + [label, ...cells].join(" | ") + " |");
  }
  return [...rows, end].join("\n");
}

export function matchesTable(text, lang) {
  const normalized = text.replaceAll("\r\n", "\n");
  return normalized.split(start).length === 2 && normalized.split(end).length === 2 && normalized.includes(table(lang));
}
