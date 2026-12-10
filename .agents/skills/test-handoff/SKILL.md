---
name: test-handoff
description: Turn the current changes (uncommitted work, else the branch's open PR) into a self-contained prompt for a separate testing agent, which verifies them and writes a report to a known path. Use when the user asks to hand the changes off for testing.
---

# Test hand-off

Two phases: **write** the prompt from the changes, and later **read** the report the testing agent returns. Talk to the user in their language; the prompt and the report are in English.

## Phase 1: write the prompt

1. Run `bash .agents/skills/test-handoff/scripts/collect-changes.sh` (optionally with a base ref; default `origin/main`). It picks the scope and prints it as `scope:`:
    - `worktree`: there are uncommitted changes (staged, unstaged, untracked); only those are handed off, against HEAD.
    - `pr`: the working tree is clean, so the current branch's open PR is handed off: its commits since the merge base with the PR's base branch. The PR title, URL and body are printed too; if it warns that local HEAD differs from the PR head, tell the user before going on.
    - `branch`: clean tree and no open PR; the branch's commits since the merge base with the base ref.
    - `none`: nothing to test; tell the user and stop.

    It also creates the hand-off directory under the git common dir (shared by worktrees, never committed). Keep its `prompt:` and `report:` paths.
2. Read the diff for that scope (`git diff HEAD` for `worktree`, `git diff <merge-base>` for `pr` and `branch`) plus every untracked file in full. Read enough of the surrounding code to know what each change does for a user, not only which lines moved. If the change came from a Jira issue, spec or PR (the PR body in `pr` scope), use its acceptance criteria and test plan.
3. Work out the scope:
    - **Surfaces**: which app (`apps/web` :3000, `apps/wallet` :3001, `apps/chat` :3002, `apps/dm` :3003, `apps/campaigns` :3008, a package, a worker) and which routes, components, modals or APIs a user reaches the change through. Shared packages (`packages/ui`, `packages/utils` ...) fan out: list the call sites that matter.
    - **Verification points**: concrete, observable checks, each with an id (`V1`, `V2`, ...), where to go, what to do, and what the expected result is. Cover the changed behaviour, its edge cases (empty, error, loading, signed-out, mobile width, dark mode, other locales when strings changed), and the regressions the change risks nearby.
    - **How to test**: the vitest files to run, whether the hermetic e2e suite covers the surface (`e2e/AGENTS.md`), and which checks need a browser walk. Say which need the real wallet or OAuth so the tester marks them `BLOCKED` instead of faking them.
    - **Out of scope**: what changed but needs no testing (formatting, comments, type-only edits) so the tester does not spend time there.
4. Write the prompt to the `prompt:` path with [references/prompt-template.md](references/prompt-template.md). It must stand alone: the testing agent has none of this conversation. Use absolute paths, the scope, the exact worktree, branch and HEAD (and the PR number and URL in `pr` scope), and the absolute `report:` path.
5. Show the user the prompt path and a short summary (surfaces, number of verification points, anything the tester cannot do alone). Offer to print the prompt in full for pasting. Do not start the testing agent yourself unless the user asks.

## Phase 2: read the report

When the user says the report is back (or hands you a pasted report):

1. Read the `report:` path from Phase 1. Without it, list `<git-common-dir>/test-handoff/` and take the newest directory that has a `report.md`; confirm the id with the user if there are several recent ones.
2. Check the report against the prompt: every `V*` id has a status, `FAIL` items have repro steps and evidence, and the tested HEAD matches the one in the prompt. A mismatched HEAD means the code moved after the hand-off: say so.
3. Summarise for the user: pass/fail/blocked counts, each `FAIL` with your read of the likely cause in the code (`file:line`), and each `BLOCKED` with what is needed to unblock it. Propose fixes; change code only after the user agrees.
4. After fixes, offer a new hand-off that re-tests the failed ids plus the regressions the fix could cause.

## Rules

- The prompt describes behaviour to verify, not code to review. Line-level review belongs in `code-review-pr`.
- Never ask the tester to sign wallet transactions, post to real social accounts, push, commit or change code; it reports only.
- Don't paste secrets or `.env*` values into the prompt. Name the env file the tester needs and let it read the file locally.
- An item the tester could not verify is `BLOCKED` with a reason, never `PASS`.
