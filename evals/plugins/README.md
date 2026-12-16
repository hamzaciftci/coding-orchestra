# Local Codex marketplace

From a clean checkout, build a local marketplace in a **new** directory. Keep it available while the marketplace is configured. Staging requires Node 18+ and no packages.

```sh
node evals/plugins/stage.mjs ../coding-orchestra-market
codex plugin marketplace add ../coding-orchestra-market
codex plugin list --marketplace coding-orchestra --available --json
codex plugin add coding-orchestra@coding-orchestra
codex plugin list --marketplace coding-orchestra --json
```

For Turkish, replace the add command with `codex plugin add coding-orchestra-tr@coding-orchestra`. Both packages expose the same seven skill names. Choose one language and one installation method per environment.

Each package starts with its own [Agent Plugins manifest](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json). The staging script separates the two skill trees, brings along the icon and license, and generates a compatible `.codex-plugin/plugin.json` for older clients from the same metadata. This keeps the English installation from copying the entire checkout. Changes to the checkout do not update an existing staged directory.

## Check for duplicate installations

```sh
codex plugin list --json | node evals/plugins/check.mjs
```

To include direct installs, append existing skill directory paths to the Node command, such as `.agents/skills`. Only the piped inventory and the directories you supply are inspected. A successful check means no conflicts in those sources. Look at `active` to confirm which plugin is enabled. Exit 1 reports overlapping names, exit 2 means the inventory could not be checked. The checker never removes anything.

## Verification

Run `node --test evals/tests/plugins.test.mjs`. Set `ORCHESTRA_CODEX_BIN` to an installed native Codex executable to include the local CLI test. It creates separate temporary homes and projects, checks both listings and compares installed skills with the originals. It does not invoke a model. Tested with Codex CLI 0.174.0 on Windows.

The shared 1024 px icon is generated with `python evals/plugins/icon.py` using Pillow. Regeneration is optional.
