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

**Your app works. Is it ready to ship?** Coding Orchestra helps you use [Claude Code](https://claude.com/product/claude-code) or [Codex](https://openai.com/codex/) to find out what could break, what to fix first and how to test the fix.

The package includes seven [Agent Skills](https://agentskills.io/home) designed for Next.js and serverless web apps. A skill is a guide your coding assistant follows to review a specific part of your project. Your assistant can also run the included scripts to check its findings.

<p align="center">
  <a href="#the-skills"><strong>Skills</strong></a> ·
  <a href="#quick-start"><strong>Install</strong></a> ·
  <a href="#usage"><strong>First review</strong></a> ·
  <a href="docs/examples/refunds.md"><strong>Sample report</strong></a>
</p>

## What you get

- **A place to start.** When you take over an unfinished project, you get a list of missing pieces, ranked by which ones could block a release.
- **A clearer picture of what a change affects.** For example, you can check whether a change to your order system would break older versions of your app.
- **Evidence for your decision.** Ask your assistant to point to the file and line behind each finding, list the tests it ran and flag anything it couldn't verify.

> **Sample decision — Can we enable partial refunds?**
>
> Keep them disabled for now. The server reports success, but an older version of the app can't read the new order status. Enable partial refunds once the affected apps can read the status and the release checks pass. [Read the sample report.](docs/examples/refunds.md)

## The skills

Think of the skills as roles on a software team. **One coordinator and six specialists** work within your coding assistant. You only need one assistant to use all seven.

| Skill | Team role | How it helps you |
| --- | --- | --- |
| 🎻 [`production-delivery`](skills/production-delivery/SKILL.md) | Tech lead | Reviews the whole project, prioritizes fixes and asks for your approval before editing. |
| 🛡️ [`security-audit`](skills/security-audit/SKILL.md) | Security specialist | Reviews who can access which data in an app you're authorized to assess and documents risks with evidence. |
| ⚙️ [`backend-engineering`](skills/backend-engineering/SKILL.md) | Backend developer | Checks server behavior, such as what happens if the same payment notification arrives twice. |
| 🗄️ [`database-api-design`](skills/database-api-design/SKILL.md) | Database architect | Plans database and API changes in stages so older versions of your app can keep working. |
| 🎨 [`frontend-engineering`](skills/frontend-engineering/SKILL.md) | Frontend developer | Reviews loading states, error recovery and how the interface works with a keyboard. |
| 🧪 [`testing-qa`](skills/testing-qa/SKILL.md) | QA engineer | Identifies the riskiest user actions and designs tests for different user roles. |
| 🚀 [`deployment-readiness`](skills/deployment-readiness/SKILL.md) | DevOps engineer | Identifies release blockers, checks to run after deployment and steps to roll back if needed. |

If you're unsure where to start, use `production-delivery` to [review all six areas](skills/production-delivery/references/audit-lenses.md). For a specific question, call one specialist directly.

## Quick start

Choose your coding assistant below. Use **one installation method and one language** per destination. These commands install the English skills. [Turkish instructions](README.tr.md#hızlı-başlangıç) are also available.

### Claude Code plugin

Open Claude Code and run these commands **inside Claude Code**, one at a time. The first adds the marketplace. The second installs the English plugin.

```text
/plugin marketplace add hamzaciftci/coding-orchestra
/plugin install coding-orchestra@coding-orchestra
```

Choose the installation scope when prompted. If the plugin doesn't appear, run `/reload-plugins` or start a fresh session. Then [run your first review](#usage).

### Codex

**1. Download the package.** If you have Git, run these commands in a terminal. Without Git, extract **Source code (zip)** from the [latest release](https://github.com/hamzaciftci/coding-orchestra/releases/latest) and open a terminal in the folder containing `install.sh` and `install.ps1`.

```bash
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
```

**2. Choose the commands for your terminal.** Run just the first line to preview the destination without writing files. Check that the path points to `.agents/skills` in your home directory. On Windows the path ends in `\.agents\skills`. Run the second line to install.

**Windows · PowerShell 5.1 or later**

```powershell
./install.ps1 -Agent codex -DryRun
./install.ps1 -Agent codex
```

**macOS, Linux or Git Bash**

```bash
./install.sh --agent codex --dry-run
./install.sh --agent codex
```

**3. Check the installation.** Start a new Codex session in your own project. Open `/skills` and look for `production-delivery`. If it's missing, see [troubleshooting](docs/usage.md#troubleshooting).

<details>
<summary>Other installation options, updates and removal</summary>

To install for both assistants with the scripts, replace `codex` with `all`. English is the default. For Turkish, add `--tr` or `-Tr`. The language ZIPs are for [manual installation](docs/usage.md#manual-installation) and omit the installers.

[Project installation](docs/usage.md#bash-or-powershell) · [Local Codex plugin](docs/usage.md#codex-plugin) · [Upgrade from v1](docs/usage.md#upgrading-from-v1) · [Update or remove](docs/usage.md#update-or-remove)

</details>

## Usage

**Open the folder of the app you want to review.** Start a new chat in Claude Code or Codex and paste this request. Adapt the first two lines to a task your users perform.

```text
Use production-delivery to review the process of placing an order in this project.
What happens between clicking the button and saving the order?
List release blockers first. Give a file and line number for each finding.
Separate the tests you ran from anything you couldn't verify.
Leave the files unchanged. Show me a plan and wait for my approval.
```

**What should you look for?** The [review report](skills/production-delivery/references/templates.md#audit-report-and-roadmap) should identify the affected flow, show evidence of the problem and recommend a first fix. Once you've reviewed the plan and chosen the scope, try “Fix only the first item, run the relevant test and show me the result. Do not deploy.”

### Call a skill directly

| Installation | Start your request with |
| --- | --- |
| Claude Code English plugin | `/coding-orchestra:production-delivery` |
| Claude Code installer or manual copy | `/production-delivery` |
| Codex | `$production-delivery` or select it from `/skills` |

Replace `production-delivery` with the name of another skill to focus the review. For example, ask `database-api-design` “How can we rename `users.fullname` while keeping older versions of the app working?”

**Explore further** · [User guide](docs/usage.md) · [Refund example](#review-a-change-before-release) · [Architecture](#architecture) · [Tests](#tests) · [Distribution](#distribution) · [Results](#results) · [CHANGELOG](#changelog)

### Try the included example

For this optional example, switch to the **Coding Orchestra folder** in your terminal. If you only installed the plugin, [download the source](#codex) first. This offline check uses Node.js 18 or later and lists the names of environment variables the sample app uses.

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

This example requires a Git clone of Coding Orchestra with the `v2.0.0` and `v2.0.1` tags. ZIP downloads omit the Git history.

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
