# Skills

Reusable workflows shared by every coding agent that works in this repo. Claude Code reads this directory through the `.claude/skills` symlink and exposes each skill as `/<name>`; Codex reads `.agents/skills` directly and exposes `$<name>` (verified 2026-09-14 with `codex exec`); other agents that follow the [Agent Skills](https://agentskills.io) layout pick them up the same way, and any agent can simply open `SKILL.md` by path.

## Adding a skill

1. Create `.agents/skills/<name>/SKILL.md` with frontmatter `name: <name>` (must equal the directory) and a `description` of at most 200 characters: one sentence on what it does, then "Use when ..." with a concrete trigger. No keyword lists, no "always use this".
2. Keep `SKILL.md` a router under ~120 lines: purpose, inputs, ordered steps, the few hard rules, links to `references/`. Long templates, command listings and pitfall lists go in `references/<topic>.md`; deterministic steps go in `scripts/` (bash, `set -euo pipefail`, exit 0 for reports).
3. Write for any harness: no Claude- or Codex-specific tool names. Say "spawn a sub-agent if your harness supports it, otherwise do it inline", "the Figma MCP `get_design_context` tool", "your harness's browser tool".
4. Don't restate repo rules; link to `AGENTS.md`, `docs/architecture.md`, `docs/i18n.md` or the nested `AGENTS.md` of the area.
5. Add `disable-model-invocation: true` when the skill should run only when the user asks for it (anything that pushes, posts or deploys). Claude Code enforces the flag; Codex does not, so the root `AGENTS.md` also names those skills as ask-first.
6. Run `node .github/scripts/validate-agent-config.mjs`; CI runs the same check.

## Changing the rules

Rules live in `AGENTS.md` (root and nested) and `docs/`. Skills reference them. When a rule changes, change the doc once; don't patch every skill that mentions it. Run the `audit-agent-docs` skill after a large refactor or once a month to catch statements the code has outgrown.

## Keeping it true

Three layers keep these files from drifting away from the code:

1. **Every push**: the `code-checks` job (`ci.yml`) runs `validate-agent-config.mjs` as its last step. It fails on broken paths, commands that no longer exist, dev ports that differ from the `dev` scripts, a package missing from the layer map, an app without a guide, a CI job missing from `monitor-pr-ci`, hooks that differ between Claude and Codex, and harness-specific tool names in a skill.
2. **Every PR**: the PR template asks whether `AGENTS.md` / `docs/` were updated when a command, port, dependency, layer, workflow or product behaviour changed. Reviewers hold the line on that box.
3. **Every month**: `agent-docs-audit-reminder.yml` opens an issue labelled `agent-docs-audit`; assigned to the `AUDIT_ASSIGNEE` set in that workflow (change it there to rotate); the assignee runs the `audit-agent-docs` skill (claim-by-claim verification plus a fresh-eyes review by a context-free sub-agent), opens a PR, appends to `docs/agent-docs-audit.md` and closes the issue.

Ownership: the person who changes a command, a dependency, a workflow or a layer changes the doc in the same PR. Nobody owns the docs as a separate job.
