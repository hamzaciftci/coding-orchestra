// Maintainers: node installer/hash-release.mjs v2.0.0
// Read committed bytes from a trusted tag. The native installers need neither Git nor Node.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ref = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(ref ?? "")) throw Error("Pass a release tag, e.g. v2.0.0");
const cwd = fileURLToPath(new URL("../", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd });
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const roots = ref.startsWith("v1.") ? ["skills-en", "skills"] : ["skills", "locales/tr/skills"];

for (const root of roots) {
  const trees = new Map();
  const files = git("ls-tree", "-r", "--name-only", ref, "--", root).toString().trim().split("\n");
  for (const file of files) {
    const [name, ...parts] = file.slice(root.length + 1).split("/");
    if (!parts.length) throw Error(`Missing skill files in ${ref}:${root}`);
    if (!trees.has(name)) trees.set(name, new Set());
    const entries = trees.get(name);
    for (let i = 1; i < parts.length; i++) entries.add(`D ./${parts.slice(0, i).join("/")}`);
    entries.add(`F ${hash(git("show", ref + ":" + file))} ./${parts.join("/")}`);
  }
  console.log(`# ${ref} ${root}`);
  for (const [name, entries] of trees) {
    console.log(name, hash([...entries].sort().join("\n") + "\n"));
  }
}
