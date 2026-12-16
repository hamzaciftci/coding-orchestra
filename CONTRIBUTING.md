# Contributing to Coding Orchestra

Start with the [architecture guide](docs/architecture.md) or [usage guide](docs/usage.md). For a suspected vulnerability, follow the [security policy](SECURITY.md) before opening a public report.

## Documentation changes

Update both [English](README.md) and [Turkish](README.tr.md) instructions in the same pull request. Keep commands, file paths and release claims aligned. Test examples on the bundled fixtures or in a disposable directory. For installation examples, check the destination with `--dry-run` or `-DryRun` first.

Preview relative links, heading anchors and diagrams on GitHub. Keep the [banner](assets/banner.svg) self-contained at 1200 × 320 and check its alternative text in both languages.

## What makes a good contribution

A skill earns its place by changing what an agent does. Before adding a line, ask: would a current model get this wrong without it? If not, leave it out. Good material is:

- **Stack-specific knowledge** that is easy to get wrong: a framework default that changed, a platform limit, a library trap.
- **Boundaries**: what needs the user's approval, what must never be printed or run.
- **Deliverable shapes**: report formats and checklists that make results comparable.
- **Scripts** for work that should be done the same way every time.

General engineering advice ("write clean code", "handle errors") does not belong here; models already have it.

## Skill format

Skills follow the [Agent Skills specification](https://agentskills.io/specification). Each one is a folder:

```
skills/<name>/
├── SKILL.md              # required
├── references/*.md       # detail loaded on demand
├── scripts/*.mjs         # Node 18+, no dependencies, read-only by default
└── agents/openai.yaml    # display name, short description, default prompt (Codex)
```

`SKILL.md` frontmatter:

```yaml
---
name: my-skill              # lowercase, hyphens, must match the folder name
description: What the skill does, in the third person. Use when <the situations that should trigger it>.
license: MIT
compatibility: Requirements and the stack it is written for.
metadata:
  version: "2.2.0"          # example, match the current plugin manifests
  source: coding-orchestra
---
```

Rules the validator enforces:

- Only specification fields in frontmatter. No tool-specific keys (`allowed-tools` aside), so every agent can load the file.
- `description` up to 1024 characters, saying both what and when.
- `SKILL.md` body up to 120 lines and 2,000 estimated tokens. Reference files allow up to 200 lines, with a contents section past 100.
- Every reference and script is mentioned in `SKILL.md`; reference files do not link to other files.
- UTF-8 without BOM, LF line endings.

Style:

- Explain why. A reason generalizes; a bare rule does not. Avoid all-caps directives.
- Describe the outcome and the constraints, and leave the method to the model unless a fixed procedure really is required.
- Say when to read each reference file.
- Follow the project's conventions first: a skill should tell the agent to prefer what the codebase already does.

## English and Turkish

`skills/` (English) is the source of truth. `locales/tr/skills/` mirrors it file for file: the same headings, code blocks, tables and links, with prose translated. Scripts are identical in both; after changing one, run:

```bash
node evals/sync-scripts.mjs
```

A change to an English skill should come with the matching Turkish change. If you cannot write Turkish, say so in the pull request and someone will help.

## Checking your change

```bash
node evals/validate.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

If you changed a description, rerun the trigger test; if you changed `security-audit`, rerun the audit benchmark. Both are described in [`evals/README.md`](evals/README.md). A change that makes a skill longer should come with evidence that it makes results better.

Scripts must never read or print secret values, write outside a path the user gave, or send requests other than the ones the user asked for.

## Pull requests

1. Branch from the latest `main` in a fork or a checkout you can push to. Keep the `v1.1.0` tag for context comparisons.
2. Make the change in both languages. Run the validator before every commit and the offline suite before requesting review.
3. Describe the behavior you expect, include the commands and results, and identify anything you could not verify. Use redacted examples.
4. Review the [Validate workflow](.github/workflows/validate.yml) results for all three operating systems. For release changes, follow the [version checks](docs/architecture.md#from-change-to-release).

## Release checks

Use a full clone with tags. The offline suite needs Bash, Git and Node. On Windows it also checks Windows PowerShell and PowerShell 7. Run the following from the repository root in Bash.

```sh
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
```

If a skill changes, refresh the marked tables in both READMEs from `node evals/context-cost.mjs --table --lang en` and `--lang tr`. Use the [evaluation guide](evals/README.md) to choose the appropriate tests. Never report mock results as model performance.

For each release, generate the **previous trusted tag's** catalog entries with `node installer/hash-release.mjs vX.Y.Z`. Append the two language sections once to `installer/releases.sha256` in UTF-8 with LF endings. Check an upgrade from the previous release without force. Keep both portable manifests, both Claude manifests, marketplace versions, all skill versions and the changelog in sync.

Run `node evals/validate.mjs --expect-version vX.Y.Z` for the intended release. After checking the reviewed commit, run `python3 .github/package-release.py HEAD ../orchestra-release` with Python 3.9+ and a new output directory. It builds from committed files, verifies the contents and writes two ZIPs and `SHA256SUMS`. Check the downloads again after publication. The script never creates tags or uploads files.

## Code of conduct

Be respectful and constructive. Assume good intent.

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
