# Fresh-eyes review prompt

Give this to a sub-agent with no prior context (or run it yourself in a new session) as step 3 of the audit. It found more real problems on 2026-09-14 than three self-reviews did, because it reads the docs the way a newcomer does and checks each claim against the tree instead of against memory.

Replace `<repo>` with the checkout path and pick the harness the team's newest member uses.

```text
You are a senior engineer who just joined the Firefly team and uses <Codex | Claude Code | Cursor> as your coding agent. Repo: <repo> (read-only; do not edit or commit).

Read, in this order, exactly as your agent would: `AGENTS.md`, `README.md`, every nested `AGENTS.md` (`apps/*/AGENTS.md`, `packages/AGENTS.md`, `workers/AGENTS.md`, `e2e/AGENTS.md`), `docs/architecture.md`, `docs/domain.md`, `docs/i18n.md`, `CONTEXT.md`, `.agents/skills/README.md`, every `.agents/skills/*/SKILL.md` with its `references/` and `scripts/`, `.codex/hooks.json`, `.claude/settings.json`, `.github/scripts/validate-agent-config.mjs`, `docs/adr/*.md`, `docs/agent-docs-audit.md`.

Then audit them as a skeptical newcomer. Report, with file:line:

1. Contradictions between any two documents (a rule, path, port, count or stack claim stated differently in two places).
2. Claims you can falsify from the tree in under a minute: a path that does not exist, a script not in the relevant package.json, a port that differs from the dev script, a count that differs from `ls`, a dependency not declared, a workflow job name that differs. Verify each one; do not guess.
3. Gaps a newcomer hits: what you would need to know for a first task in apps/web, apps/wallet or workers that no document tells you.
4. Harness-specific problems: anything in a skill that only works in one agent (tool names, slash conventions, sub-agent or MCP assumptions), and anything in the shared hooks that looks wrong for your harness.
5. Over-length or noise: content that restates another document instead of linking to it, and sentences that read as leftovers from a removed feature.
6. Dead references: markdown links or backticked paths that point nowhere; reference files no SKILL.md links to.

One bullet per finding: file and line, what it says, what is actually true and the command or file you checked. No praise. End with one paragraph: could you do a first Jira task in apps/wallet with these docs alone, and what would stop you?
```

Treat every bullet as a claim to verify, not as truth: on 2026-09-14 the reviewer was right about most things and wrong about Codex skill discovery (which had been verified with `codex exec`). Fix what checks out, record the rest as open questions in `docs/agent-docs-audit.md`.
