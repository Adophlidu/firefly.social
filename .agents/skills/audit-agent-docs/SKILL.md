---
name: audit-agent-docs
description: Checks every factual statement in AGENTS.md, the nested AGENTS.md files, docs/ and .agents/skills against the current code and recent merges, and proposes corrections. Use monthly or after a large refactor.
disable-model-invocation: true
---

# Audit the agent docs

The structural validator (`node .github/scripts/validate-agent-config.mjs`) catches broken paths, layer-table drift, missing guides and commands that no longer exist, but not sentences the code has outgrown (a dropped dependency, a renamed directory, a changed behaviour). This skill is the semantic pass. The monthly reminder issue (`.github/workflows/agent-docs-audit-reminder.yml`) is the trigger; close it with a link to the audit commit.

## Inputs

- Optional: a date or commit range. Default: merges into `main` since the last entry in `docs/agent-docs-audit.md`, or the last 30 days.

## Steps

1. **Collect what changed.** `git log --merges --since=<date> --format='%h %s' origin/main`, plus `git diff --stat <last-audit-commit>..origin/main -- package.json apps/*/package.json packages/*/package.json workers/*/package.json .github/workflows rules eslint.config.mjs`. Dependency, script, workflow and rule changes are where stale statements come from.
2. **Extract claims.** Read the root `AGENTS.md`, every nested `AGENTS.md`, `docs/architecture.md`, `docs/i18n.md`, `docs/domain.md` and each `SKILL.md` root. For each concrete claim (a path, a command, a port, a dependency, a stack, a check name, a count) note the file and line, then verify it against the tree, not against memory: paths exist, scripts exist in the named `package.json`, ports match the `dev` script, dependencies are declared, workflow job names match, counts match `ls`. For behaviour claims (what a bridge does, what a worker serves) open the file the claim points at.
3. **Fresh-eyes pass.** Spawn a sub-agent with no prior context (or a new session) using `references/fresh-eyes-prompt.md`, for the harness the team's newest member uses. It reads the docs like a newcomer and reports contradictions, falsified claims, gaps, harness-specific problems, noise and dead references. Verify each bullet before acting on it.
4. **Classify** each finding as wrong (fix now), stale-but-harmless (fix now, cheap), or unverifiable (ask the team; list the question).
5. **Apply the fixes** in the docs and skills, keeping each file's style and length limits. Don't add new rules or sections during an audit; correct and delete. When a fix is to the code rather than the docs (a script that should exist, a config that lists a dead directory), make it if it is small and safe, otherwise open an issue.
6. **Record the audit**: append a dated entry to `docs/agent-docs-audit.md` with the range checked, the number of claims verified, the corrections made (file: what), and open questions. Run the validator, then hand the diff to the `commit` skill.

## Rules

- Evidence beats recollection: every correction cites the file or command that proves the new statement.
- Delete rather than hedge. A claim you cannot verify and nobody can confirm comes out.
- The audit changes docs, skills and small config; it does not refactor application code.
