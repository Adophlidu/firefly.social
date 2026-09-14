# PR body template

Mirrors `.github/PULL_REQUEST_TEMPLATE.md`. Passing `--body` to `gh pr create` replaces GitHub's auto-fill, so reproduce this structure yourself. Omit optional parts that do not apply; do not write "N/A".

```markdown
Closes FW-XXXX

## Description

<1–3 bullets saying WHAT changed, then the context a reviewer needs:
WHY the change was made (quote the user's request when it helps), the root
cause and how it was diagnosed (for bug fixes), key design decisions and
alternatives considered, and which parts are riskiest.>

**Risk**: Low / Medium / High — affected surfaces: apps/web / apps/wallet / packages/<name>

## Screenshots

<Screenshots or a screen recording of the visual changes. Delete this
section for non-visual changes.>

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

- `Closes FW-XXXX` is the first line. Omit it entirely when there is no Jira issue (the `Check Jira Issue Key` workflow will then fail on the title; surface that to the user).
- Keep the `## Ready?` checklist verbatim and tick only the items that are true for this PR.
- Never tick "**AI PRs:** Manually verified" yourself. Ask the user whether they verified the change and leave it unchecked unless they say yes.
- A reviewer should be able to read the body cold and understand why the change exists. Generic descriptions ("update code", "fix bug") are not acceptable.
- Everything in English: title, body, branch name, commits.
