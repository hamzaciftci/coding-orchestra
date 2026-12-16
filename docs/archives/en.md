# Coding Orchestra

Seven Agent Skills help Claude Code and Codex review, test and release Next.js and serverless web applications. Each folder in `skills/` includes its own instructions and supporting files.

## Try a review

1. Verify your ZIP against `SHA256SUMS` on the [release page](https://github.com/hamzaciftci/coding-orchestra/releases). Extract it into a new directory.
2. Copy the entire `skills/production-delivery` folder into `~/.claude/skills/` for Claude Code or `~/.agents/skills/` for Codex. Keep one language per location. If the folder already exists, check for local edits before replacing it. Skip this step if the plugin is already installed.
3. Start a fresh session in your project and ask the following question.

> Use production-delivery to review my last commit. Which user journeys changed? Show the relevant tests and flag gaps in the evidence. Leave my files unchanged.

To remove a manual installation, move only the folders you copied outside the scanned directory. For installers, automated checks and examples, use the [full repository](https://github.com/hamzaciftci/coding-orchestra).
