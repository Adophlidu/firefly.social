---
name: monitor-pr-ci
description: Polls a Firefly PR until CI passes and review threads are resolved, fixing CI failures and addressing review comments. Use when asked to watch a PR, wait for checks, or handle review feedback.
disable-model-invocation: true
argument-hint: '<PR number or URL> [polling interval]'
---

# Monitor PR CI and reviews

Poll a pull request's CI checks and review threads, fix what fails, answer or fix what reviewers raised, reply and resolve, and report when everything is green.

Command details live in `references/gh-queries.md` (PR lookup, the four per-iteration queries, GraphQL thread query with REST fallback, reply/resolve/re-review calls, status and report shapes) and `references/ci-fixes.md` (check name to workflow to fix recipe).

## Arguments

`$ARGUMENTS` has two optional, space-separated parts:

1. PR number or full GitHub PR URL. If omitted, look up the PR for the current branch; if there is none, ask the user for the link.
2. Polling interval such as `30s`, `2m`, `5min`. Default `6m`.

Derive `owner/repo` from the URL or from the local checkout. Print one line confirming the PR, repo and interval, then start; no further questions unless a rule below says so.

## Loop

Label each iteration `[Check N/30]`. Stop after 30 iterations and ask whether to continue.

1. Fetch the PR state; if `CLOSED` or `MERGED`, stop and say so. Then run the four queries from `references/gh-queries.md` (checks, PR-level reviews, inline comments, review threads). Run all four every iteration: a query skipped because the last iteration was empty silently drops new comments. If GraphQL fails, use the REST fallback and remember that threads cannot be resolved on this run.
2. Print the status summary (CI table plus unresolved threads). Ignore threads that are resolved or whose last comment is your own.
3. Decide:
    - Any failed check: fix CI (below), then return to step 1.
    - Unresolved threads (whether CI is pending or green): address them (below), then return to step 1.
    - Pending checks and no threads: wait one interval, then return to step 1.
    - All checks pass and no threads: print the final report and stop.

Wait between polls with whatever your harness offers for a timed wait; if none, run `sleep <seconds>` as a background command. After a fix-and-push, wait about 30 seconds before the next poll so CI has restarted.

## Fixing CI

For each failed check, take the run ID from the check's `link`, read the failed log, and follow the recipe for that check in `references/ci-fixes.md`. Fix failures without asking. If the failure is pre-existing on `origin/main`, an infra problem, or a flaky test, report it and ask how to proceed instead. Commit as `fix: resolve CI <check-name> failure`, push, and keep going until no failed checks remain; a rerun often reveals the next error in the same check.

## Addressing review threads

For each unresolved thread, read the comment and the code it points at, then classify it:

- Code change needed: make the change, reply with what changed and why, resolve the thread.
- Question only: reply with the answer, resolve the thread.
- You disagree or would not fix it: ask the user before replying or resolving. This is the only case that needs user input; for the other two, print a one-line note per thread and proceed.

When the iteration's threads are done: commit the code changes together as `fix: address PR review feedback` with a bullet per fix, push, and request re-review from the reviewers who commented. A reply, resolve or re-review call that fails is a warning, not a stop; the pushed fix still reaches the reviewer. On the REST fallback, skip resolving and tell the user which threads to resolve by hand.

## Rules

- Never force-push or amend. Each fix round is a new commit with no AI attribution lines.
- Do not re-run CI jobs (`gh run rerun`) unless the user asks.
- Track which threads you have handled so later iterations do not redo them.
- Abort only if `gh` is unauthenticated, the PR does not exist, or it is closed or merged.
