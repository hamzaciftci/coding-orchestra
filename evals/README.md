# Evals

Use Node 22, 24 or 26 and a full Git clone with tags for the offline suite. Run `node --test --test-concurrency=1 evals/tests/*.test.mjs` from the repository root in Bash. Optional browser, native plugin and model exercises have separate prerequisites. Recorded historical results are in [RESULTS.md](RESULTS.md).

| What | Command | Needs a model? |
|---|---|---|
| Structure, spec compliance, size budgets, links, EN/TR parity, manifests | `node evals/validate.mjs` | no |
| Validator regression tests and replay of six saved selection runs | `node --test evals/tests/validation.test.mjs` | no |
| Context footprint, v1 vs current | `node evals/context-cost.mjs [--lang tr]` | no |
| Verify both generated context tables | `node evals/context-cost.mjs --check-readme` | no |
| Offline selection and cost regression checks | `node --test evals/tests/selection.test.mjs` | no |
| Skill selection proxies | `evals/trigger/` | only for new model answers |
| [Bilingual quality examples](quality/README.md) | `node evals/quality/check.mjs` | no |
| [Local Codex marketplace](plugins/README.md) | `node --test evals/tests/plugins.test.mjs` | no |
| [Refund replay](fixtures/order-contract/README.md) | `node --test evals/tests/orders.test.mjs` | no |
| [Eight UI states](fixtures/order-ui/README.md) | `node evals/fixtures/order-ui/check.mjs` | no, requires Playwright and Chromium |
| Audit quality on seeded flaws | `evals/audit/` | yes |

## validate.mjs

Run `node evals/validate.mjs` before every commit. It checks the seven expected names in both languages, frontmatter, size budgets, local file links, Codex interface fields, resource paths, Markdown structure and byte-for-byte script parity. It also checks both marketplace entries, plugin manifests and the latest release heading in `CHANGELOG.md`. This static check cannot establish translation quality or prove that an agent discovers a skill.

For a release, add `--expect-version v2.0.1` with the intended tag. The leading `v` is optional. The command fails if the tag disagrees with the package metadata.

One historical warning is expected. In `results/2026-10-05/audit.json`, run 11 (Haiku, first v2 draft) reports 14 + 6 out of 30 but lists only nine missed items. The original report is unavailable. The validator preserves the recorded numbers and rejects other score/count discrepancies.

## context-cost.mjs

Run `node evals/context-cost.mjs --lang en` or `--lang tr` to compare the current tree with the local `v1.1.0` Git tag. The historical listing counts each name and description. The separate Codex scenario substitutes a fixed project-relative location for the description. Use one listing at a time. The body loads on activation and the references column assumes every reference was read. Scripts, their output and the surrounding chat are excluded.

The original heuristic rounds each listing entry, body and individual reference separately. Divide Unicode code points by four for English or three for Turkish. Even identical paths get different estimates under those two assumptions. These are comparative estimates, not a tokenizer measurement or a bill. JSON retains `v1`, `v2` and `scenarios`, adding `bySkill` and `codexListing`.

Generate each README block on stdout and replace the existing block including the comment markers. Both languages use the same calculation. These table commands work without the historical Git tag.

```bash
node evals/context-cost.mjs --table --lang en
node evals/context-cost.mjs --table --lang tr
node evals/context-cost.mjs --check-readme
```

## trigger/

### Current selection profiles

The scripts build prompts and score supplied answers offline. No model is invoked. The profiles simulate different information available at selection time. They do not establish what a particular installed agent sees or how often it activates a skill.

| Profile | What appears in the prompt | Cases per language and split |
|---|---|---:|
| `codex` | Names and sample paths under `.agents/skills/` | 7 in scope + 7 near misses |
| `description` | Names and the current descriptions | 7 in scope + 7 near misses |
| `direct` | Names and paths, with an explicit `$skill-name` in each request | 7 explicit requests |

`selection.json` contains 28 paired English and Turkish cases, 56 requests altogether. Each skill has one positive and one adjacent out-of-scope request in each split. Both translations stay in the same split. Tune on `dev`, freeze the changes and reserve `holdout` for evaluation. The labels are public. Give only the printed prompt to the evaluator in a fresh context. Keep the two languages, splits and profiles separate. Explicit invocation measures whether the named skill was selected and has no negative denominator.

```bash
node evals/trigger/prompt.mjs --profile codex --split dev --lang en
node evals/trigger/score.mjs --profile codex --split dev --lang en answers.json --json
```

Use the same flags for the prompt and scorer. Return one flat JSON object with every printed ID as a key and a skill name or explicit `null` as its value. IDs encode profile, split and language to prevent mixing results. Invalid answer sets fail before any score is emitted. Valid runs distinguish a missed activation (`missed`), selection of a different skill (`wrongSkill`) and an unnecessary activation (`unnecessary`). Tests with synthetic answers verify scoring logic only.

### Historical selection proxy

Omit both `--profile` and `--split` to use the original mixed-language requests and output format.

- `queries.json`: 46 requests in English and Turkish. 32 should activate a skill; 14 are out of scope, including near misses (a bug fix, a refactor, a CI workflow, a React Native feature).
- `prompt.mjs` prints a prompt containing one version's skill listing and all requests.
- `score.mjs` expects a single JSON object with each ID from `"1"` through `"46"` exactly once. Each answer must be a skill name for that version or an explicit `null`. Missing, extra, duplicate or invalid entries fail the whole run before any score is printed.

```bash
node evals/trigger/prompt.mjs --version v2 --lang en > prompt.txt
# give prompt.txt to a model, save its JSON reply as answers.json
node evals/trigger/score.mjs --version v2 answers.json
```

This is a proxy. It isolates the descriptions from everything else in a real session and asks about all requests in one call. It is good for comparing two sets of descriptions and for catching a description that steals requests from its neighbour; it does not predict absolute trigger rates in a given agent. Each version is scored against its own design (v1 intended `general-coding` to load on any coding task), and the last column counts how often a skill loads on requests the current design says need none.

## audit/

Does a skill make an audit find more, and does it report better?

- `fixtures/leaky-shop/` is a small Next.js + Prisma + Supabase + Stripe project with 30 seeded flaws. It contains no real credentials and is never built or run.
- `audit/answers.json` lists the flaws in two tiers: 18 standard classes (SQL injection, missing auth, XSS) and 12 that need knowledge of this stack (a cron check that passes with `Bearer undefined`, a `startsWith("/")` redirect guard, roles read from `user_metadata`, a table with no row level security). It also lists five report qualities, such as separating confirmed findings from unverified ones.
- `audit/run.mjs` runs the task under one condition (`none`, `v1` or `v2`) with a logged-in `codex` or `claude` CLI and saves the report. The fixture is copied outside the repository first so the agent cannot read the answer key, and the skill under test is handed over as a file, so skills installed on the machine do not interfere.
- `audit/grade.mjs` scores saved reports by keyword patterns.

```bash
node evals/audit/run.mjs --agent claude --condition none --model haiku --tag 1
node evals/audit/run.mjs --agent claude --condition v2 --model haiku --tag 1
node evals/audit/grade.mjs evals/results/local/*.md --missed
```

Keyword grading is cheap and repeatable but only shows that a report mentions a flaw. Read a sample of reports too; the recorded results were graded by reading each report against the key.

Run each condition at least three times. Variance between runs of a small model is larger than the difference between conditions on a single run.

`run.mjs` could not be exercised end to end in the environment where these skills were developed (the `claude` CLI there was not logged in and the installed `codex` CLI was too old for its model catalogue), so the recorded results were produced by running the same task and prompts through subagents instead. Treat the runner as a starting point and check its first output by hand.

## Known limits

- One fixture, written by the same author as the skills and the inventory script. Several seeded flaws correspond to patterns the script looks for. A second fixture written by someone else would be a fairer test.
- Small samples. See RESULTS.md for exact run counts.
- The historical audit benchmark covers only `security-audit`. Selection accuracy alone cannot establish the quality of a skill's output.
