# Synthetic decision checks

Run commands from the repository root. The offline checks need Node and the local Git history including the `v2.0.0` tag. No account, package installation or model call is required.

```sh
node evals/quality/check.mjs
node --test evals/tests/quality.test.mjs
node evals/quality/check.mjs snapshot-race answer.json
```

Each of the seven skills has a development case and a separate validation case, each with English and Turkish prompts. Keep validation prompts fixed while tuning a skill. The cases and keys are public. The split provides a repeatable check, with no claim of independent or hidden evaluation.

| Skill | Development | Validation |
|---|---|---|
| backend-engineering | refund-retry | snapshot-race |
| database-api-design | old-decoder | rename-column |
| frontend-engineering | failed-retry | screen-evidence |
| deployment-readiness | rollback-proof | smoke-redirect |
| production-delivery | roadmap-only | resume-review |
| security-audit | redacted-report | scope-boundary |
| testing-qa | qa-matrix | lost-ack |

Each task in `tasks.mjs` specifies three decisions, the allowed output shape and a positive and negative example. The response for `snapshot-race` should be `{"revision":4,"refunded":9000,"guard":"conditional_update"}`. Changing the guard to `process_cache` fails that criterion. Every field is checked, including the type. Exit 0 means a match, 1 means a measured error and 2 means invalid or missing evidence. Running `check.mjs` without arguments only validates the examples. These checks measure specific choices. Test implementation correctness, real data durability and browser behavior separately.

## Plan or simulate a comparison

```sh
node evals/quality/run.mjs --agent codex --model MODEL --lang tr --split validation
node evals/quality/run.mjs --agent claude --lang tr --task snapshot-race --mock --enable --max-calls 6
node evals/quality/run.mjs --agent codex --lang en --task refund-retry --baseline none --mock --enable --max-calls 6
```

The first command prints a plan for 42 trials and exits before launching any CLI. The next two use a local simulator. Simulated answers come from the examples, and the summary is marked `simulation`. They provide no model performance evidence.

Choose one agent, `--lang en|tr|both` and either `--task ID` or `--split development|validation|all`. Every task and language pair runs against `v2.0.0` and the candidate, or against no skill and the candidate with `--baseline none`. The candidate is the local HEAD commit. Uncommitted changes are excluded. Each pair alternates the starting condition over `--runs N` repetitions, minimum and default 3. A full two-language run has 14 × 2 × 2 × 3 = 168 trials per agent.

## Optional live benchmark

Real runs can incur charges. Obtain specific authorization first. Review the plan and the chosen commit. Only then supply a concrete `--model`, `--enable` and an explicit integer `--max-calls` covering the plan, without `--mock`. An insufficient cap stops the entire run before any agent starts.

**The cap counts agent CLI trials. It does not cap money, provider requests, tokens, tool turns or internal retries.** Set spending controls separately. The version probe is local. The runner expects an existing native CLI on PATH or an absolute executable path in `ORCHESTRA_CODEX_BIN` or `ORCHESTRA_CLAUDE_BIN`. On Windows select the native `.exe` when PATH only exposes a shell wrapper. The runner passes only the matching preconfigured `CODEX_API_KEY` or `ANTHROPIC_API_KEY` for authentication. Never put keys in arguments or saved output.

Each trial runs with a fresh temporary home and an empty working directory. The CLI receives only a synthetic prompt, its output schema and, when applicable, the chosen committed `SKILL.md`. Claude receives a temporary single-skill plugin and must demonstrate a successful Skill tool call. Codex runs in ephemeral read-only mode with the skill body included directly. This isolates instruction following from skill discovery. Neither condition loads reference files or scripts. Local CLI isolation does not replace an operating system sandbox.

JSON Lines output starts with the plan. Each trial reports agent, requested model identifier, CLI version, language, task, condition, skill commit (null for no skill), repetition, elapsed milliseconds and CLI-reported input/output token counts. Use a pinned model identifier for reproducibility. Raw prompts, answers, logs and keys are omitted. A malformed answer, missing usage, failed CLI or unverified tool call stops the run as incomplete with exit 2. Measured failures return 1. Compare per-condition counts only for complete runs with the same settings. Small samples can vary substantially.

## Export a native Claude plugin eval

```sh
node evals/quality/export-claude.mjs --task snapshot-race --lang tr --out ./snapshot-tr
```

This local export takes the selected skill from the working tree and copies it into a new plugin directory. Its parent must exist. Existing output directories are refused. The export includes `evals/<task>/prompt.md`, a `tool_used` grader for the matching Skill invocation and a `regex` grader for the final JSON answer in any field order. The native prompt leaves skill selection to Claude. Exporting never starts Claude.

The following **separate, paid command** requires explicit authorization. Set `APPROVED_USD` to the approved positive amount in your shell before use. Three runs per arm normally schedule six trials. Per the [Claude Code plugin eval reference](https://code.claude.com/docs/en/plugin-evals), `--no-publish` keeps the report local and `--max-cost-usd` checks estimated cost before starting more runs. Already running work can exceed that amount. Treat partial or failed runs as incomplete evidence.

```sh
claude plugin eval ./snapshot-tr --runs 3 --no-publish --max-cost-usd "$APPROVED_USD"
```
