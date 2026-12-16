# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [2.2.0] — 2026-12-16

[English ZIP](https://github.com/hamzaciftci/coding-orchestra/releases/download/v2.2.0/coding-orchestra-en-v2.2.0.zip) · [Türkçe ZIP](https://github.com/hamzaciftci/coding-orchestra/releases/download/v2.2.0/coding-orchestra-tr-v2.2.0.zip) · [SHA256SUMS](https://github.com/hamzaciftci/coding-orchestra/releases/download/v2.2.0/SHA256SUMS) · [Verify downloads](SECURITY.md#checking-a-release)

### Added
- Stage a local Codex marketplace with separate English and Turkish packages, portable manifests, matching icons and a duplicate-install checker.
- Validate 14 bilingual quality cases offline, simulate CLI results, and export a single case for Claude plugin eval. The opt-in runner prints a plan before any model use.
- Compare description-based, name-and-path and explicit skill selection with separate development and holdout prompts. Keep historical scores separate.
- Generate both language tables from one context report. Distinguish listing estimates, skill bodies and optional references.
- Include a partial refund walkthrough, browser captures and a reproducible release packaging command.

### Notes
- New quality fixtures and CLI simulations are not measurements of model performance. The earlier audit discrepancy remains documented.
- Local Codex plugin tests use temporary homes. Existing manual and installer paths remain available.

## [2.1.0] — 2026-12-16

### Added
- Review a Git range or working tree, identify likely clients and tests, and carry findings between sessions with content hashes. Evidence that changes needs verification again.
- Compare simple request and response contracts from an older client's perspective. Try compatible and breaking examples alongside local refund replay tests.
- Check expected health response types and JSON fields. Status-only checks still work.
- Report eight UI states across two viewport widths. The optional Playwright demo exercises keyboard focus and input recovery without contacting a payment provider.

### Changed
- Smoke checks reject cross-origin targets and unexpected external redirects. Run an explicit check for each authorized origin.
- Installers recognize unmodified v2.0.1 skill folders.

## [2.0.1] — 2026-12-16

### Fixed
- Stage each skill before replacing it. Check published file hashes to protect local edits and unrelated skills. Reject ambiguous installer targets and conflicting language flags.
- Let smoke checks finish naturally on Windows, including multiple requests in one process.
- Reject incomplete or malformed selection answers and flag inconsistent historical audit counts.
- Provide a release checklist when production-delivery runs on its own in English or Turkish.

### Added
- Run offline tests on Linux, Windows and macOS. Check the complete skill inventory and marketplace versions.

## [2.0.0] — 2026-10-05

A redesign for current models and for the Agent Skills standard. See the README for the
reasoning and `evals/RESULTS.md` for measurements.

### Changed
- **Eleven skills became seven.** `fullstack-delivery` merged into `production-delivery`;
  `ui-ux-polish` merged into `frontend-engineering`. Every remaining skill was rewritten:
  a short `SKILL.md` (outcome, boundaries, judgment calls) plus reference files that load
  on demand.
- **Portable format.** Frontmatter uses only Agent Skills specification fields; the
  non-standard `trigger:` field is gone. Each skill ships `agents/openai.yaml` for Codex.
- **Layout.** English skills live in `skills/` and are the default; Turkish skills moved
  to `locales/tr/skills/`. Both sets have identical structure and scripts.
- **Installers** take `--agent claude|codex|all`, install into `~/.claude/skills` or
  `~/.agents/skills` (or a project), replace skills cleanly, refuse to overwrite a
  same-named skill from elsewhere without `--force`, and can remove retired v1 skills
  with `--prune-legacy`. The default language is now English.

### Added
- Helper scripts (Node 18+, no dependencies): `attack-surface.mjs` (entry points,
  middleware coverage, cron, row level security, risky patterns), `env-inventory.mjs`
  (variable names only, never values) and `smoke.mjs` (post-deploy GET checks).
- Claude Code plugin and marketplace manifests (`coding-orchestra`, `coding-orchestra-tr`).
- `templates/AGENTS.md`: an optional six-line working agreement for `AGENTS.md` / `CLAUDE.md`.
- `evals/`: validator (spec, size budgets, links, EN/TR parity), context-cost comparison,
  skill-selection test and a seeded-flaw audit benchmark with recorded results.

### Removed
- `general-coding` and `bug-fix-refactor`. Current models follow this practice without a
  skill, and a skill that claims every coding task costs context on all of them. The
  working agreement template covers the rules worth keeping always on.

## [1.1.0] — 2026-07-06

### Added
- **English skill set** (`skills-en/`) — full English translations of all 11 skills,
  alongside the Turkish originals in `skills/`.
- Language selection in the installers: `--en` / `-En` (English) and `--tr` /
  `-Lang tr` (Turkish, default).

### Changed
- READMEs (EN + TR) document both language sets and the new installer flags.

## [1.0.0] — 2026-07-06

### Added
- Initial public release. 🎻
- 11 professional software-engineering skills for Claude Code:
  - `general-coding`, `backend-engineering`, `frontend-engineering`,
    `fullstack-delivery`, `security-audit`, `bug-fix-refactor`,
    `database-api-design`, `deployment-readiness`, `ui-ux-polish`,
    `testing-qa`, and the `production-delivery` master orchestrator.
- Cross-platform installers (`install.sh`, `install.ps1`) supporting global,
  project-scoped, and custom install targets.
- English and Turkish READMEs, MIT license, and contribution guide.

## Release links

[Latest release and checksums](https://github.com/hamzaciftci/coding-orchestra/releases/latest) · [All releases](https://github.com/hamzaciftci/coding-orchestra/releases) · [Upgrade from v1](docs/usage.md#upgrading-from-v1)

[2.2.0]: https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.2.0
[2.1.0]: https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.1.0
[2.0.1]: https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.0.1
[2.0.0]: https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.0.0
[1.1.0]: https://github.com/hamzaciftci/coding-orchestra/releases/tag/v1.1.0
