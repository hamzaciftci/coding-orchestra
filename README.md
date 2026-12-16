<p align="center">
  <strong>English</strong> · <a href="README.tr.md" lang="tr">Türkçe</a>
</p>

<h1 align="center">
  <img src="assets/banner.svg" width="100%" alt="Coding Orchestra — Six specialists and one delivery orchestrator for Claude Code and Codex. Security audits, test planning and release checks.">
</h1>

<p align="center">
  <a href="https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml"><img src="https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml/badge.svg?branch=main" alt="Validation on main"></a>
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases/latest"><img src="https://img.shields.io/github/v/release/hamzaciftci/coding-orchestra?label=version&amp;color=6E56CF" alt="Latest published version"></a>
  <a href="skills/deployment-readiness/scripts/"><img src="https://img.shields.io/badge/Node.js-18%2B-397649" alt="Node.js 18+ for helpers"></a>
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases"><img src="https://img.shields.io/github/release-date/hamzaciftci/coding-orchestra?label=published&amp;color=397649" alt="Latest release date"></a>
  <a href="https://agentskills.io/specification"><img src="https://img.shields.io/badge/format-Agent%20Skills-A74629" alt="Agent Skills"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-6E56CF" alt="MIT license"></a>
</p>

**Coding Orchestra** gives [Claude Code](https://claude.com/product/claude-code) and [Codex](https://openai.com/codex/) seven local [Agent Skills](https://agentskills.io/home) for Next.js and serverless projects. Ask for a release review to see which issues block shipping, where they occur in your code and what to fix first.

<p align="center">
  <a href="docs/usage.md"><strong>User guide</strong></a> ·
  <a href="docs/architecture.md"><strong>Technical guide</strong></a> ·
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases/latest"><strong>Download</strong></a>
</p>

<p align="center">
  <a href="#quick-start">Quick&nbsp;start</a> · <a href="#the-skills">Skills</a> · <a href="#usage">Usage</a> · <a href="#review-a-change-before-release">Refund&nbsp;example</a> · <a href="#architecture">Architecture</a> · <a href="#tests">Tests</a> · <a href="#distribution">Distribution</a> · <a href="#results">Results</a> · <a href="#changelog">CHANGELOG</a>
</p>

## Quick start

**See a review first** · [Can we release partial refunds?](docs/examples/refunds.md) An older client can receive a successful response and still fail to read the order status.

Choose one method and one language per destination. The [installation guide](docs/usage.md#install) covers project scope, offline copies, [updates](docs/usage.md#update-or-remove) and [migration from v1](docs/usage.md#upgrading-from-v1).

### Claude Code plugin

Run these commands in Claude Code.

```text
/plugin marketplace add hamzaciftci/coding-orchestra
/plugin install coding-orchestra@coding-orchestra
```

### Codex

Install the [local Codex plugin](docs/usage.md#codex-plugin) or use the scripts below. For a direct install, clone the source and enter the repository.

```bash
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
```

**Bash** · Preview the destination with the first command. Run the second to install.

```bash
./install.sh --agent codex --dry-run
./install.sh --agent codex
```

**Windows PowerShell 5.1+** · Preview first, then install.

```powershell
./install.ps1 -Agent codex -DryRun
./install.ps1 -Agent codex
```

Use `all` in place of `codex` to install for both agents. English is the default. For Turkish, use `--tr` or `-Tr`, or choose the `coding-orchestra-tr@coding-orchestra` plugin. The default Codex destination is `~/.agents/skills/`.

### Your first review

Open your application in a fresh agent session and try this request.

> We're releasing checkout on Friday. Review the flow from the buy button to the order record. List release blockers with file and line references, note any checks you couldn't run, and wait for approval before editing.

Compare the response with the [audit and roadmap template](skills/production-delivery/references/templates.md#audit-report-and-roadmap).

## The skills

Use [`production-delivery`](skills/production-delivery/SKILL.md) for a whole project. It reviews [six areas](skills/production-delivery/references/audit-lenses.md), ranks the work and asks for scope approval before edits. The final review includes a release decision and rollback steps.

For a focused task, choose one specialist.

| Specialist | What it checks |
| --- | --- |
| [`security-audit`](skills/security-audit/SKILL.md) | Maps entry points in an authorized application and reports evidence, impact and confidence for each finding. |
| [`backend-engineering`](skills/backend-engineering/SKILL.md) | Checks permissions, retries and serverless limits for Server Actions, webhooks and jobs. |
| [`database-api-design`](skills/database-api-design/SKILL.md) | Plans staged schema or API changes around older clients and database locks. |
| [`frontend-engineering`](skills/frontend-engineering/SKILL.md) | Reviews UI states, keyboard access, accessibility and App Router behavior. |
| [`testing-qa`](skills/testing-qa/SKILL.md) | Prioritizes tests by risk and maps which roles can perform each action. |
| [`deployment-readiness`](skills/deployment-readiness/SKILL.md) | Lists environment variable names and prepares a release checklist and smoke checks. |

## Usage

Describe a task or choose a skill directly. For example, ask `database-api-design` how to rename `users.fullname` without breaking older clients.

| Installation | Explicit invocation |
| --- | --- |
| Claude Code plugin | `/coding-orchestra:production-delivery` |
| Claude Code installer or manual copy | `/production-delivery` |
| Codex | `$production-delivery` or select it from `/skills` |

### Try the included example

From the repository root, run this offline check with Node.js 18 or later. The helper reads source and example files and reports names only.

```bash
node skills/deployment-readiness/scripts/env-inventory.mjs evals/fixtures/leaky-shop
```

The [sample app](evals/fixtures/leaky-shop/) reads **eight variables**. One finding you can trace is `MAIL_FROM` in [the export route](evals/fixtures/leaky-shop/app/api/export/route.ts). It is missing from [`.env.example`](evals/fixtures/leaky-shop/.env.example).

The other helpers also run without npm dependencies. Replace the sample paths and URL with targets you own or have permission to check. The last command sends HTTP requests.

```bash
node skills/security-audit/scripts/attack-surface.mjs path/to/project
node skills/deployment-readiness/scripts/env-inventory.mjs path/to/project
node skills/deployment-readiness/scripts/smoke.mjs http://127.0.0.1:3000 login api/health=200
```

### Review a change before release

The [sample review](docs/examples/refunds.md) recommends keeping the new status disabled until older clients can read it. The [local refund demo](evals/fixtures/order-ui/) deliberately fails on the first attempt. The reason stays in the field. On retry, focus moves to the confirmation. These captures show the test form at 360 px.

<p align="center">
  <a href="docs/examples/refund-360-error.png"><img src="docs/examples/refund-360-error.png" width="230" alt="The failed request preserves the reason and returns focus to the field"></a>
  <a href="docs/examples/refund-360-success.png"><img src="docs/examples/refund-360-success.png" width="230" alt="Keyboard focus moves to the confirmation after retry"></a>
</p>

#### Compare two commits

Ask for a review of one branch or compare two commits locally. The [change review helper](skills/production-delivery/references/change-review.md) maps likely clients, dependencies, tests and relevant specialists. It prints Markdown by default. Use `--json` for a handoff, then `--previous report.json` to flag changed evidence. Static matches need review, especially for generated routes and remote consumers.

```bash
node skills/production-delivery/scripts/delivery.mjs . --base v2.0.0 --head v2.0.1
```

#### Check client compatibility

Run the [contract examples](evals/fixtures/order-contract/) offline from this repository. The first comparison **should exit 1**. The previous client cannot read `partially_refunded`, and its request does not include the new required currency and language fields. The response also renames `orderId` to `id`. The second comparison **should exit 0**. It keeps the old status values and adds an optional amount. Upgrade readers before sending a new status.

```bash
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/next.json
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/compatible.json
node --test evals/tests/orders.test.mjs
```

The tests simulate duplicate, delayed and interrupted events locally. They never send a payment. With Playwright and Chromium already installed, run `node evals/fixtures/order-ui/check.mjs` to check four form states at 360 and 1440 pixels. Before release, [verify the health response](skills/deployment-readiness/SKILL.md) against the expected content type and fields on an authorized environment. A passing example alone cannot clear a live release.

## Architecture

Each folder in [`skills/`](skills/) and its [Turkish mirror](locales/tr/skills/) is self-contained. Other agents that support Agent Skills can use the same folders. [Claude Code](https://code.claude.com/docs/en/skills) and [Codex](https://learn.chatgpt.com/docs/build-skills) can expose different metadata.

1. **Select** · Depending on the client and its settings, the agent matches your request or uses the skill you name. Routine coding and bug fixes can skip this step.
2. **Review** · The agent reads `SKILL.md`, loads relevant references and runs optional helpers under the host’s permissions. `production-delivery` works alone or coordinates installed specialists in parallel when the host supports subagents.
3. **Decide** · A review can end at the proposed roadmap. After approval, the agent checks each change across the affected layers.

The references cover **Next.js App Router, React, TypeScript, Tailwind CSS, Node.js, PostgreSQL, Supabase, Prisma, Vercel and Stripe**. You can install the skills without running any of these services.

[Architecture diagram and file layout](docs/architecture.md) · [Optional project agreement](templates/AGENTS.md)

## Tests

Run the [CI checks](.github/workflows/validate.yml) and additional offline evaluations in Bash from a full Git clone with the `v1.1.0` tag. Use a Node.js version from the CI matrix.

```bash
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

[GitHub Actions](https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml) runs on pull requests, pushes to `main`, `v*` tags and manual requests. The matrix pairs Linux with Node.js 22, Windows with 24 and macOS with 26. Linux also builds both ZIP files and verifies their checksums. Tag runs check the manifest versions against the tag.

## Distribution

**Install a published release** · [GitHub Releases](https://github.com/hamzaciftci/coding-orchestra/releases/latest) provides English and Turkish plugin archives and `SHA256SUMS`. [Verify your ZIP](docs/usage.md#update-or-remove) before installing. Download the full source if you need the installer scripts.

**Publish a package** · Maintainers can [reproduce the archives](.github/package-release.py) from a reviewed commit. The [release process](docs/architecture.md#from-change-to-release) separates read-only CI validation from publishing a GitHub Release.

**Deploy your application** · The skills run locally. Ask `deployment-readiness` to review build evidence, deployment checks and rollback steps. Obtain explicit approval before deploying through your application’s own process, then [verify the release](skills/deployment-readiness/references/release-checklist.md).

## Results

### Current context estimates

<!-- context-cost:start -->
Cells show estimated tokens in **English / Turkish**. The two listing columns model separate scenarios. The Codex estimate uses a sample project path. References load on demand.

| Skill | Name + description | Codex (name + path) | Body | All references |
|---|---:|---:|---:|---:|
| `backend-engineering` | 120 / 201 | 16 / 21 | 861 / 1264 | 2908 / 4059 |
| `database-api-design` | 126 / 213 | 16 / 21 | 881 / 1274 | 3343 / 4782 |
| `deployment-readiness` | 116 / 204 | 17 / 22 | 906 / 1306 | 2687 / 3824 |
| `frontend-engineering` | 123 / 203 | 17 / 22 | 1014 / 1471 | 2587 / 3666 |
| `production-delivery` | 77 / 123 | 16 / 21 | 1148 / 1650 | 2925 / 4156 |
| `security-audit` | 115 / 207 | 14 / 18 | 1193 / 1757 | 3121 / 4446 |
| `testing-qa` | 112 / 198 | 12 / 15 | 788 / 1127 | 1706 / 2364 |
| **Total** | 789 / 1349 | 108 / 140 | 6791 / 9849 | 19277 / 27297 |
<!-- context-cost:end -->

Use `node evals/quality/check.mjs` for the offline checks on 14 tasks and 28 bilingual prompts. The [quality guide](evals/quality/README.md) separates test examples, simulated CLI runs and optional model comparisons. Model runs require explicit opt-in and may incur charges.

### Historical results

The [October 2026 evaluation](evals/RESULTS.md) compared v2.0.0 with v1.1.0. The selection test chose the right skill for **31–32 of 32** relevant requests and loaded none for **14 of 14** unrelated requests. Individual skill bodies shrank by 57–86%, while the English listing grew by 23%. Opening all references can offset the savings.

Sonnet found all 30 seeded flaws without a skill, with v1 and with the first v2 draft. Haiku averaged 25.7 with the shipped v2, 21.5 with v1 and 19.5 without a skill. Audit token use was similar to v1. The author built the fixture, samples were small, and the tests did not cover Codex. The [evaluation notes](evals/README.md) document a count discrepancy in an early draft run.

## CHANGELOG

| Release | Highlights |
| --- | --- |
| [v2.2.0](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.2.0) | Added a local Codex marketplace, offline quality checks in both languages, shared context estimates and a partial refund walkthrough. |
| [v2.1.0](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.1.0) | Added Git change reviews, evidence tracking, API contract comparisons, health response checks and refund replay tests. |
| [v2.0.1](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.0.1) | Protected local edits during upgrades, fixed Windows smoke checks and expanded offline testing to Linux, Windows and macOS. |

[Full changelog](CHANGELOG.md) · [All releases](https://github.com/hamzaciftci/coding-orchestra/releases)

## Project resources

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [MIT license](LICENSE) © 2026 Hamza Çiftçi

<sub>Coding Orchestra is independent of Anthropic and OpenAI. Claude and Claude Code are trademarks of Anthropic. Codex is a trademark of OpenAI.</sub>
