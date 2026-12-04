# Batch Dependabot PR body

Reproduce the repo PR template structure (passing `--body` replaces GitHub's auto-fill). No Jira line unless there is a real `FW-XXXX`. No AI attribution.

```markdown
## Description

- Consolidates the <N> open Dependabot PRs into a single patch-upgrade PR.
- Bumps: `<pkg>` <old>→<new> (<surfaces>), …
- Closes: #<n1> #<n2> …

**Risk**: Low — patch-only dependency bumps across <surfaces>.

## Ready?

Did you do any of the following? If not, no worries, but if you can
it's really helpful.

- [ ] Documented what's new
- [ ] Added in-code documentation (wherever needed)
- [ ] Wrote tests for new components/features
- [ ] Updated `AGENTS.md` / `docs/` if this changes a command, port, dependency, layer, workflow or product behaviour agents rely on
- [ ] Ran the linter to ensure style guidelines were followed
- [ ] **AI PRs:** Manually verified the changes work as intended
```

## Rules

- List every closed Dependabot PR number under `Closes:`.
- Name each unique bump with old→new and the surfaces touched (e.g. `workers`, `apps/web`, `packages/ui`).
- If any Dependabot PR was left open (major / downgrade / override), say so in the Description and do not list it under `Closes:`.
- Raise **Risk** above Low when minors or high-surface packages (Next, Vite, React) are included.
- Never tick "Manually verified" unless the user said they verified.
