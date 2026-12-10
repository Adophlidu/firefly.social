# Prompt template

Fill every `<...>`; drop sections that do not apply. The block below is the whole prompt the testing agent receives.

````markdown
# Test request: <one-line summary of the change>

You are a testing agent. Verify the change described below in the Firefly monorepo and write a report. Do not change code, commit, push, sign wallet transactions or post to real social accounts. Report only.

## Where

- Worktree: `<absolute path>`
- Branch: `<branch>` at `<short HEAD>` (base `<base ref>` at `<short sha>`). Run `git -C <worktree> rev-parse --short HEAD` first; if it differs, note it in the report and test what is there.
- Scope: <uncommitted changes in the working tree, against HEAD | PR #<n> (<URL>), commits since <base> | branch commits since <base>>. Test the worktree as it is; do not stash, reset, pull or check out anything.
- Repo guide: `<worktree>/AGENTS.md`; e2e guide: `<worktree>/e2e/AGENTS.md`.

## What changed

<2–6 sentences on the user-visible behaviour before and after, and why.>

Changed areas:

| Area | Files | What changed |
| --- | --- | --- |
| <apps/web> | <n> | <summary> |

Out of scope (changed but needs no testing): <formatting, comments, type-only ...>

## Setup

- <`pnpm install`, `pnpm packages:build` if a package changed>
- <dev server: `pnpm --filter <pkg> dev` on :<port>, or reuse a running one>
- <env files needed: `.env.local`, `apps/web/.env.local` — read locally, never print values>
- <feature flags or env vars the surface needs>
- <account state: signed out / signed in with a Farcaster/Lens/X session / wallet connected>

## Automated checks

Run these and record the result of each:

- `<pnpm --filter @dimensiondev/firefly-web exec vitest run tests/...>`
- `<pnpm test:e2e:ci -- <spec>>` <only when the hermetic suite covers the surface>

## Verification points

For each point: do the steps, compare with the expected result, and record evidence.

### V1 — <title>

- Where: <URL / route / component / API>
- Steps: <1. ... 2. ...>
- Expected: <observable result>

### V2 — <title>

...

### Regression points

- R1 — <nearby behaviour that must still work>: <steps> → <expected>

## Report

Write the report to `<absolute report path>` (create the file; the directory exists). If you cannot write there, put the whole report in your final message between the lines `=== TEST REPORT BEGIN ===` and `=== TEST REPORT END ===` so it can be pasted back.

Use exactly this shape:

    # Test report: <id>

    - Tested HEAD: <short sha> (expected <short HEAD>)
    - Environment: <OS, browser + version, app URL, viewport(s), theme(s), locale(s)>
    - Summary: <n> PASS, <n> FAIL, <n> BLOCKED, <n> SKIPPED

    ## Automated checks

    | Command | Result | Notes |
    | --- | --- | --- |

    ## Results

    | Id | Status | Evidence |
    | --- | --- | --- |
    | V1 | PASS | <what you saw; screenshot path> |

    ## Failures

    ### V<n> — <title>
    - Steps to reproduce: ...
    - Expected: ...
    - Actual: ...
    - Evidence: <screenshot paths, console errors, network responses (status + endpoint), log excerpts>

    ## Blocked / skipped

    - V<n>: <why, and what would unblock it>

    ## Other observations

    <bugs or oddities found outside the listed points; mark them as unrelated if they also happen on main>

Status values: `PASS` (seen to work), `FAIL` (seen to break), `BLOCKED` (could not run: missing env, account, wallet signature, service down), `SKIPPED` (deliberately not run, with a reason). Never mark a point `PASS` you did not observe. Save screenshots next to the report and refer to them by absolute path.
````
