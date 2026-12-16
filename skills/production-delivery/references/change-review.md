# Review a change and resume with evidence

Run from this skill's directory. The command reads a local Git repository and prints Markdown by default. Use `--json` for a reusable report. Save stdout outside the project only when requested. It never runs project code, installs packages or executes tests.

## Pick a scope

```sh
node scripts/delivery.mjs <repo>
node scripts/delivery.mjs <repo> --base main --head HEAD --json
```

Pass the repository root. The default compares HEAD to the working tree, including staged, unstaged and non-ignored untracked files. With only `--base`, the working tree is still the target. With `--head`, the two resolved commits are compared directly. To review changes since a branch point, pass the merge base explicitly. A rename appears as removal and addition.

Start with `changed`. Inspect the suggested `dependencies`, API `clients` and `tests` at the target revision. Follow local imports and literal Next.js API paths back to the user flow. For an order status change, check the route, the client decoding its response, the screen showing the status and its tests. Use only relevant `specialists` or their audit lenses. Documentation-only edits need no specialist by default.

Review `uncertainties`. Static matching covers relative imports, common `@/` aliases and literal API paths in JS/TS. Dynamic routes, generated clients, external callers and removed code need manual confirmation. Source reads skip sensitive names, symlinks, files over 1 MiB and content beyond 32 MiB. Missing evidence always needs review.

## Hand off a review

Use a short stable issue ID across specialists and sessions. Supply fresh observations in a JSON file only when the corresponding checks were performed. Example with fictional review results:

```json
{
  "schemaVersion": 1,
  "findings": [
    {"id":"orders-status","specialist":"backend-engineering","files":["app/api/orders/route.ts"],"status":"verified"},
    {"id":"orders-status","specialist":"testing-qa","files":["tests/orders.test.ts"],"status":"open"}
  ]
}
```

```sh
node scripts/delivery.mjs <repo> --findings findings.json --json
node scripts/delivery.mjs <repo> --previous report.json
node scripts/delivery.mjs <repo> --previous report.json --findings rechecked.json --json
```

Use the same project and intended target when resuming. A version 1 report contains the comparison scope, impact lists and one record per ID with specialists, status and SHA-256 per evidence file. Use repository-relative paths with forward slashes. Never include secrets, raw logs or customer data in IDs or paths.

An open observation outweighs a verified one. A changed or missing evidence file forces `needs-verification`, which persists across reports. Rerun the relevant checks and submit fresh observations for the affected finding's files. Do not reuse an old findings file as new verification. A hash only shows whether bytes changed. Report actual test outcomes and any unavailable checks separately.
