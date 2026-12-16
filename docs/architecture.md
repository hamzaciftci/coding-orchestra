[Project](../README.md) · **English** / [Türkçe](architecture.tr.md) · [Usage guide](usage.md)

# Architecture and release checks

Coding Orchestra distributes seven self-contained Agent Skills. The host agent selects instructions, reads supporting files and runs tools using its own permissions. The repository ships no application server, hosted API or database.

## How a request becomes a review

```mermaid
flowchart TD
    A["User request"] --> B{"Agent selects a skill"}
    B -->|No match| C["Agent handles the task directly"]
    B -->|Whole project| D["production-delivery"]
    B -->|Focused task| E["One specialist"]
    D -->|When installed| E
    D --> F["Review evidence and scope"]
    E --> G["References and optional scripts"]
    G --> F
```

For example, a request to review a launch can load [`deployment-readiness`](../skills/deployment-readiness/SKILL.md) directly. A whole-project engagement begins with [`production-delivery`](../skills/production-delivery/SKILL.md). It covers [six areas](../skills/production-delivery/references/audit-lenses.md), compares client calls with the server contract, and checks feature completeness. The coordinator works alone or with installed specialists. Where the host supports subagents, independent reviews can run in parallel.

The [roadmap](../skills/production-delivery/references/templates.md) is the approval point. A review-only request ends there. For approved work, the agent verifies each change and records unresolved issues in its final verdict. These are instructions for the agent. The host and project permissions control actual access.

## What loads and when

| Stage | Files | Purpose |
| --- | --- | --- |
| Discovery | [`SKILL.md` frontmatter](../skills/deployment-readiness/SKILL.md) | `name` and `description` identify the task and when to select it. Other fields are `license`, `compatibility` and `metadata`. |
| Selection | `SKILL.md` body | Defines the outcome, boundaries and decisions for one task. |
| Detail | [`references/`](../skills/deployment-readiness/references/) | Single-level links lead directly to stack notes, checklists or report formats. |
| Execution | [`scripts/`](../skills/deployment-readiness/scripts/) where present | Optional Node.js helpers collect repeatable evidence. |
| Display | [`agents/openai.yaml`](../skills/deployment-readiness/agents/openai.yaml) | Supplies Codex with a display name, short description and default prompt. |

This pattern is called progressive disclosure. General bug fixes and refactors can skip the skill bodies entirely. Keep project-wide policy in the [working agreement](../templates/AGENTS.md).

## Packaging and runtime

- **Content.** [`skills/`](../skills/) is the English source. [`locales/tr/skills/`](../locales/tr/skills/) mirrors the file structure and uses identical helper scripts. The [marketplace](../.claude-plugin/marketplace.json) points to separate [English](../.claude-plugin/plugin.json) and [Turkish](../locales/tr/.claude-plugin/plugin.json) plugin roots.
- **Installation.** [Bash](../install.sh) and [PowerShell](../install.ps1) compare directory fingerprints against the source, its other language and a [catalog of known releases](../installer/releases.sha256). Each replacement is staged outside the scanned directory and checked before activation. Recovery is per skill. Fingerprints help detect local edits. Obtain the installer itself from a trusted source.
- **Codex plugins.** The [local marketplace](../evals/plugins/README.md) stages a separate package per language using the portable [plugin manifest](../plugin.json).
- **Runtime.** The Markdown files work independently of the helper scripts. The helpers use Node.js 18+ built-ins. The [change review](../skills/production-delivery/scripts/delivery.mjs) also uses Git. The [contract comparison](../skills/database-api-design/scripts/compare-contracts.mjs) and [UI report](../skills/frontend-engineering/scripts/ui-report.mjs) work with local evidence. Only the smoke check sends HTTP requests.
- **Target stack.** The references cover Next.js App Router, React, TypeScript, Tailwind CSS, serverless Node.js, PostgreSQL, Supabase, Prisma, Stripe and Vercel. These describe applications being reviewed. A skill installation requires none of those services.

## Reproduce the checks

From the repository root, use Git with the `v1.1.0` tag available and a Node.js version from the [CI matrix](#from-change-to-release). The test command below uses Bash. If the first command fails, see [how to fetch the baseline](../CONTRIBUTING.md#checking-your-change).

```bash
git rev-parse --verify 'v1.1.0^{commit}'
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

The [validator](../evals/validate.mjs) checks the expected skills, metadata, resources, bilingual structure, script parity and release versions. The [offline tests](../evals/tests/) exercise installers, smoke checks and validation. The context comparison estimates token counts from characters. See [evaluation methods](../evals/README.md) for the known historical warning and separate model-based tests. [Recorded results](../evals/RESULTS.md) describe specific runs. Static checks cannot verify translation quality or skill selection in a live session.

## From change to release

```mermaid
flowchart TD
    A["Reviewed commit"] --> B["Validate on Linux, Windows and macOS"]
    B --> C["Linux packages English and Turkish ZIPs"]
    C --> D["Check both ZIPs against SHA256SUMS"]
    D --> E{"Maintainer publishes release?"}
    E -->|Yes| F["Verify downloaded ZIPs"]
    E -->|No| G["No public release"]
```

The [packaging command](../CONTRIBUTING.md#release-checks) reads a Git commit. The [download checks](../SECURITY.md#checking-a-release) cover the published archives. The installer separately compares individual skill directories against its catalog to detect local edits.

1. Keep both languages in sync. For helper changes, run `node evals/sync-scripts.mjs` after editing the English source, then review the diff. Follow the [contribution guide](../CONTRIBUTING.md).
2. Check that skill metadata, both portable and Claude Code manifests, the marketplace and the latest [changelog](../CHANGELOG.md) entry agree. Run `node evals/validate.mjs --expect-version v2.2.0` with the intended tag in place of the example.
3. [Validate](../.github/workflows/validate.yml) runs on pull requests, pushes to `main`, `v*` tags and manual dispatch. The matrix pairs Ubuntu with Node 22, Windows with Node 24 and macOS with Node 26. Linux also compares context in both languages, builds both ZIP archives and verifies their checksums. Tag runs verify the version against the tag.
4. Publishing a [GitHub Release](https://github.com/hamzaciftci/coding-orchestra/releases) is a separate maintainer action. Validate has read-only repository permissions. For future upgrade recognition, [`hash-release.mjs`](../installer/hash-release.mjs) prints catalog entries from a trusted release tag.

Deploying an application reviewed with these skills follows that application's own release process. The [release checklist](../skills/deployment-readiness/references/release-checklist.md) covers verification and rollback.
