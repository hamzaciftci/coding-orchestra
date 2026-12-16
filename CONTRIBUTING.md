# Contributing to Coding Orchestra

Start with the [architecture guide](docs/architecture.md) or [usage guide](docs/usage.md). For a suspected vulnerability, follow the [security policy](SECURITY.md) before opening a public report.

## Documentation changes

Update both [English](README.md) and [Turkish](README.tr.md) instructions in the same pull request. When editing a guide, update its `.md` and `.tr.md` versions together. Keep commands, file paths and release claims aligned. Test examples on the bundled fixtures or in a disposable directory. For installation examples, check the destination with `--dry-run` or `-DryRun` first.

Preview relative links, heading anchors and diagrams on GitHub. Keep the [banner](assets/banner.svg) self-contained at 1200 × 320 and check its alternative text in both languages.

## What makes a good contribution

A skill earns its place by changing what an agent does. Would a current model get this wrong without the new line? If the answer is no, leave it out.

- Document **stack-specific behavior** such as changed framework defaults, platform limits and library pitfalls.
- Set **boundaries** around user approval and what the agent must never print or run.
- Provide **report formats and checklists** that make results comparable.
- Write **scripts** for work that should be done the same way every time.

Skip general advice such as “write clean code” or “handle errors.”

## Skill format

Skills follow the [Agent Skills specification](https://agentskills.io/specification). Each skill has its own folder.

```
skills/<name>/
├── SKILL.md              # required
├── references/*.md       # detail loaded on demand
├── scripts/*.mjs         # Node 18+, no dependencies, read-only by default
└── agents/openai.yaml    # display name, short description, default prompt (Codex)
```

### Example `SKILL.md` frontmatter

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

### Rules the validator enforces

- Only specification fields in frontmatter. No tool-specific keys (`allowed-tools` aside), so every agent can load the file.
- `description` up to 1024 characters, saying both what and when.
- `SKILL.md` body up to 120 lines and 2,000 estimated tokens. Reference files allow up to 200 lines, with a contents section past 100.
- Mention every reference and script in `SKILL.md`. Keep reference files free of links to other files.
- UTF-8 without BOM, LF line endings.

### Style

- Explain why a rule applies so the agent can generalize it. Avoid all-caps directives.
- Describe the outcome and the constraints, and leave the method to the model unless a fixed procedure really is required.
- Say when to read each reference file.
- Tell the agent to follow the project's existing conventions first.

## English and Turkish

`skills/` (English) is the source of truth. `locales/tr/skills/` mirrors its heading structure, code blocks, tables and links, with prose translated. Scripts must match byte for byte. Edit the English copy, then sync and review the diff.

```bash
node evals/sync-scripts.mjs
git diff -- skills/ locales/tr/skills/
```

A change to an English skill should come with the matching Turkish change. If you cannot write Turkish, say so in the pull request and someone will help.

## Checking your change

Run these commands in Bash from the repository root. Use Git and a Node.js version from the [CI matrix](docs/architecture.md#from-change-to-release). The first command checks that the historical baseline is available. If it fails, fetch the tag with `git fetch origin tag v1.1.0` from a remote that carries it.

```bash
git rev-parse --verify 'v1.1.0^{commit}'
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

If you changed a description, rerun the trigger test. For `security-audit` changes, rerun the audit benchmark. Both are described in [`evals/README.md`](evals/README.md). A change that makes a skill longer should come with evidence that it makes results better.

Scripts must never read or print secret values, write outside a path the user gave, or send requests other than the ones the user asked for.

## Pull requests

1. Branch from the latest `main` in a fork or a checkout you can push to. Keep the `v1.1.0` tag for context comparisons.
2. Make the change in both languages. Run the validator before every commit and the offline suite before requesting review.
3. Describe the behavior you expect, include the commands and results, and identify anything you could not verify. Use redacted examples.
4. Review the [Validate workflow](.github/workflows/validate.yml) results for all three operating systems. For release changes, follow the [version checks](docs/architecture.md#from-change-to-release).

## Release checks

Use a full clone with tags and run [all checks above](#checking-your-change). On Windows the offline suite also checks Windows PowerShell and PowerShell 7.

If a skill changes, refresh the marked tables in both READMEs from `node evals/context-cost.mjs --table --lang en` and `--lang tr`. Use the [evaluation guide](evals/README.md) to choose the appropriate tests. Never report mock results as model performance.

For each release, generate the **previous trusted tag's** catalog entries with `node installer/hash-release.mjs vX.Y.Z`. Append the two language sections once to `installer/releases.sha256` in UTF-8 with LF endings. Check an upgrade from the previous release without force. Keep both portable manifests, both Claude manifests, marketplace versions, all skill versions and the changelog in sync.

Use Python 3.9+ and a new output directory. Replace `v2.2.0` with the intended tag. Review the commit ID and working tree before packaging. The validator reads your checkout, while the packager reads committed files at `HEAD`. Uncommitted edits will be absent from both ZIPs.

```bash
git status --short
git rev-parse HEAD
node evals/validate.mjs --expect-version v2.2.0
python3 .github/package-release.py HEAD ../orchestra-release
(cd ../orchestra-release && sha256sum -c SHA256SUMS)
```

On macOS, substitute `shasum -a 256 -c SHA256SUMS` for the checksum command. Expect both archives to pass. The packager verifies the contents and writes two ZIPs and `SHA256SUMS`. It never creates tags or uploads files. After publication, [verify the downloaded archives](SECURITY.md#checking-a-release) separately.

## Code of conduct

Be respectful and constructive. Assume good intent.

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
