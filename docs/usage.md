[Project](../README.md) · **English** / [Türkçe](usage.tr.md) · [Architecture](architecture.md)

# Using Coding Orchestra

Choose **one** installation method per destination. The Claude Code plugin gives you namespaced commands. The installers let you select individual skills for Claude Code, Codex or both. For another Agent Skills client, copy a complete skill folder.

## Install

| Goal | Start here |
| --- | --- |
| Use namespaced commands in Claude Code | [Claude Code plugin](#claude-code-plugin) |
| Register a local marketplace in Codex | [Codex plugin](#codex-plugin) from a full checkout |
| Install selected skills or target a specific project | [Bash or PowerShell](#bash-or-powershell) from a full checkout or source archive |
| Copy a skill without running an installer | [Verify a language ZIP](../SECURITY.md#checking-a-release), then use [manual installation](#manual-installation) |

### Claude Code plugin

Run the marketplace command in Claude Code, then choose **one** language from the [marketplace](../.claude-plugin/marketplace.json).

```text
/plugin marketplace add hamzaciftci/coding-orchestra
```

| Language | Install command |
| --- | --- |
| English | `/plugin install coding-orchestra@coding-orchestra` |
| Turkish | `/plugin install coding-orchestra-tr@coding-orchestra` |

Choose the appropriate scope in Claude Code (user, project or local). Manage plugin updates in Claude Code.

### Codex plugin

Use one installation method per environment. From the repository root, create a new local marketplace directory and keep it available to Codex.

```bash
node evals/plugins/stage.mjs ../coding-orchestra-market
codex plugin marketplace add ../coding-orchestra-market
codex plugin add coding-orchestra@coding-orchestra
codex plugin list --json | node evals/plugins/check.mjs
```

The last command checks enabled plugins. If you previously installed skills directly into `~/.agents/skills`, include that directory in the [duplicate check](../evals/plugins/README.md).

```bash
codex plugin list --json | node evals/plugins/check.mjs "$HOME/.agents/skills"
```

### Bash or PowerShell

Clone the repository or extract **Source code** from [GitHub Releases](https://github.com/hamzaciftci/coding-orchestra/releases). The single-language archives omit the installers. Keep `installer/` and both language trees beside the scripts.

```sh
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
```

For a first run, preview just `deployment-readiness` for Codex. Check the destination before running the second line.

**Bash** · macOS, Linux or Git Bash with `sha256sum` or `shasum`

```bash
./install.sh --agent codex --skill deployment-readiness --dry-run
./install.sh --agent codex --skill deployment-readiness
```

**Windows PowerShell 5.1+**

```powershell
./install.ps1 -Agent codex -Skill deployment-readiness -DryRun
./install.ps1 -Agent codex -Skill deployment-readiness
```

Without options, the scripts install all seven English skills for Claude Code under `~/.claude/skills/`. Codex uses `~/.agents/skills/`. A project installation puts the same hidden directories under the project root. **`--project` targets your current directory**, which may still be the Coding Orchestra checkout. To target another project from here, use `--dir` with its existing path.

| [Bash](../install.sh) | [PowerShell](../install.ps1) | What changes |
| --- | --- | --- |
| `--agent all` | `-Agent all` | Choose `claude`, `codex` or `all`. |
| `--lang tr`, `--tr`, `--en` | `-Lang tr`, `-Tr`, `-En` | Select Turkish or English. Both use the same folder names, so use one language per location. |
| `--project` | `-Project` | Install in the current directory. |
| `--dir ../my-app` | `-Dir ../my-app` | Install in the specified project. |
| `--skill testing-qa --skill frontend-engineering` | `-Skill testing-qa,frontend-engineering` | Limit which skills to install. |
| `--dry-run` | `-DryRun` | Print the proposed actions without writing files. |
| `--force` | `-Force` | Back up and replace a conflicting skill. Review the conflict first. |
| `--prune-legacy` | `-PruneLegacy` | Remove recognized, unmodified legacy skills across the target, even with a skill filter. |

### Manual installation

Copy a complete folder from [English](../skills/) or [Turkish](../locales/tr/skills/) into the directory your agent scans. For example, the Codex layout should contain `~/.agents/skills/deployment-readiness/SKILL.md` alongside the skill's `references/`, `scripts/` and `agents/` directories. Check for an existing copy first.

For session-wide rules, merge the relevant parts of the [English](../templates/AGENTS.md) or [Turkish](../locales/tr/templates/AGENTS.md) working agreement into your project's `AGENTS.md` (Codex) or `CLAUDE.md` (Claude Code). Keep existing project instructions.

## Try a release review

Open **your application** in the agent. Describe the task or prefix it with the matching command.

| Installation | Explicit invocation |
| --- | --- |
| Claude Code, script or manual | `/deployment-readiness` |
| Claude Code, English plugin | `/coding-orchestra:deployment-readiness` |
| Claude Code, Turkish plugin | `/coding-orchestra-tr:deployment-readiness` |
| Codex | `$deployment-readiness` or select it from `/skills` |

> We plan to release checkout on Friday. Review the current branch and report blockers. Include the checks you ran, what still needs confirmation and a rollback plan. Do not edit files, change environment variables or deploy.

Look for a [release checklist](../skills/deployment-readiness/references/release-checklist.md) with evidence and a verdict of **Ready**, **Ready with conditions** or **Not ready**. For example, a passing build leaves the platform's environment settings unverified. Ask for the missing evidence before approving any change. After an authorized deployment, verify the actual checkout flow as well as HTTP status codes.

For a whole-project review, use [`production-delivery`](../skills/production-delivery/SKILL.md) and ask for a prioritized roadmap. The skill calls for scope approval before edits.

## Run the helpers directly

Use Node.js 18+ from the Coding Orchestra root. No package installation is required. Replace `../my-app` and the local routes with your own authorized targets.

```sh
node skills/deployment-readiness/scripts/env-inventory.mjs ../my-app
node skills/security-audit/scripts/attack-surface.mjs ../my-app
node skills/deployment-readiness/scripts/smoke.mjs http://127.0.0.1:3000 login api/health=200
```

- [Environment inventory](../skills/deployment-readiness/scripts/env-inventory.mjs) compares variable names in source and example files. It cannot confirm which values are set on a host.
- [Local inventory](../skills/security-audit/scripts/attack-surface.mjs) lists entry points for manual review. Verify each text match before drawing conclusions.
- [Smoke check](../skills/deployment-readiness/scripts/smoke.mjs) sends GET requests without following redirects. It accepts 2xx by default or an exact status such as `login=307`. Omit leading slashes in Git Bash. Only use paths safe to fetch. Keep secrets out of URLs and review output before sharing it.

All three accept `--json`. The smoke check returns `1` on a failed check and `2` on usage errors.

## Upgrading from v1

Update a clean tracking branch with `git pull --ff-only` or extract the new source archive. Keep the original agent and scope. **To keep Turkish, pass `--tr` or `-Tr` explicitly.** The default changed from Turkish in v1 to English in v2.

To preview legacy removals, combine `--prune-legacy --dry-run` (PowerShell uses `-PruneLegacy -DryRun`) with those options. Review the proposed removals before repeating the command without the dry-run flag.

| v1 | v2 |
| --- | --- |
| `fullstack-delivery` | Merged into `production-delivery`. |
| `ui-ux-polish` | Merged into [frontend review](../skills/frontend-engineering/references/polish-review.md). |
| `general-coding` | Replaced by the optional working agreement. |
| `bug-fix-refactor` | Retired. Ask the agent directly. |
| `production-delivery` and six specialists | Rewritten under the same names. |

English moved to `skills/` and became the default. Turkish moved to `locales/tr/skills/`. The former `trigger:` field is gone. The description now explains when to select each skill.

## Update or remove

- For manual updates, download the language ZIP and `SHA256SUMS` from [GitHub Releases](https://github.com/hamzaciftci/coding-orchestra/releases/latest). [Verify the ZIP](../SECURITY.md#checking-a-release) before extraction. Use the complete source for the installers.
- For Git updates, run `git pull --ff-only` from a clean checkout. Repeat the original agent, language and scope options, first with `--dry-run` or `-DryRun`.
- Remove a plugin through its client's plugin manager. For script and manual installs, move only the skill folders you installed outside the scanned directory. Keep local edits and other packages intact. Check the list in a fresh session.

## Troubleshooting

| Symptom | Next step |
| --- | --- |
| No `install.sh` or `install.ps1` in the ZIP | A language ZIP supports manual installation. Download **Source code** for the scripts. |
| Codex lists a skill twice | Run the [duplicate check](#codex-plugin) with your direct install path. Keep one language and one installation method. Preserve any local edits before removing a copy. |
| Smoke check exits with `2` | Review the URL and route arguments. Use paths on the same origin. Run separate checks for other authorized origins. |
| Missing skill | Check the printed path, language and scope. After a plugin install, try `/reload-plugins` in Claude Code. Otherwise start a fresh session. |
| Installer exits with `2` | Check skipped entries for local edits or a different skill. Other entries may have installed. To replace a reviewed conflict, select that one skill with `--skill NAME --force` or `-Skill NAME -Force`. Save the printed backup path. |
| Installer error (exit `1`) | Check for conflicting language or target options, a missing catalog, a filesystem root or an unsafe directory. Recovery is per skill. Review the reported paths and rerun the preview. |
