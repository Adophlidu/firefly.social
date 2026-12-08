---
name: create-pr
description: Commits the current changes, pushes the branch and opens a Firefly PR whose body captures the conversation's intent and decisions. Use when asked to open a PR or finish a feature branch.
disable-model-invocation: true
---

# Create PR

Turn the current work into a pull request against `main`: commit, push, then open the PR with a title and body a reviewer can read cold. The `commit` skill covers the commit alone; this skill continues through push and PR.

The body template is in `references/pr-body.md`.

## Steps

1. Commit the changes following the `commit` skill (branch check, staged diff review, `type(scope): description`), with the verification overrides below. Run a review pass on the diff first (`code-review-pr` has the Firefly checklist) and fix confirmed findings. If already committed, skip to the next step. If a check fails for a reason unrelated to this change, tell the user instead of bypassing it.
2. Push: `git push -u origin <branch>`.
3. Extract context from the conversation (below) before writing anything.
4. Open the PR:

    ```bash
    gh pr create --base main --title "<title>" --body "<body>"
    ```

    Title: same format as the commit message, at most 72 characters, with the Jira key appended when there is one: `feat(wallet): support new chain (FW-1234)`. Body: fill in `references/pr-body.md`.

5. Show the PR URL to the user (`open <PR_URL>` on macOS is fine).

## Verification (speed)

This skill overrides the `commit` skill's check list:

- **Never** run ESLint: no `pnpm lint`, `pnpm lint:ci`, `eslint`, or editor lint. Leave lint to CI.
- **Optional:** `npx prettier --write` on changed files, and/or `pnpm typecheck`, when the diff makes them useful (e.g. formatting drifted, or TypeScript-heavy changes). Skip both when the change is small or already clean; do not block the PR on running them.

## Extracting context

Read back through the conversation and pull out what the diff alone does not say:

- Intent: the problem being solved; quote the user's request if it states it cleanly.
- Root cause and how it was diagnosed (bug fixes); cite the file or line that settled it.
- Design decisions: alternatives discussed and why this one was chosen.
- Trade-offs, known limitations, and edge cases discussed but not covered.
- Risk: which parts are most likely to break, and which surfaces (`apps/web`, `apps/wallet`, `packages/<name>`) are affected.
- Jira key: any `FW-XXXX` in the conversation or branch name.

## Rules

- The base branch is always `main`. `released` is a deployment branch, never a PR base.
- CI checks the title format (`amannn/action-semantic-pull-request`) and the Jira key (`.github/workflows/pr-lint.yml`). Prefer an `FW-XXXX` in the title when there is a ticket. Without a key the workflow labels the PR `no-jira` and stays green; do not invent a ticket number.
- Never tick the "Manually verified" box on the user's behalf.
