---
name: resolve-jira-issue
description: Turns a Firefly Jira issue (FW-XXXX key or URL) into an approved plan, an implementation and a verified change. Use when the user points at a Jira issue and asks to fix or implement it.
---

# Resolve a Firefly Jira issue

Fetch the issue, classify it as Bug or Feature, write an execution plan, wait for the user to approve it, implement, verify the result (hermetic e2e by default; the user's own Chrome only for real-wallet or real-OAuth flows) and hand off to `create-pr`. The user approves the plan before any code is edited and is only hands-on when a wallet popup needs confirming.

Not for generic Jira questions ("list my issues") or for summarising code back into Jira. This skill never writes to Jira.

## Input

A Jira URL, a bare `FW-NNNN` key, or text that contains one. Parsing, fetching and the fallback when the Atlassian MCP is unavailable are in `references/jira.md`.

## Steps

1. **Fetch and classify.** Get the issue through the Atlassian MCP `getJiraIssue` tool (or the user's pasted text) and classify it with the table in `references/jira.md`. Ask one question if the type is genuinely ambiguous; otherwise proceed.
2. **Resolve the design reference.** For UI-shaped work, pull any `figma.com` link from the issue into the Figma MCP `get_design_context` tool; ask the user once if there is none. Follow `implementing-figma-designs` for how Figma work is done in this repo.
3. **Explore, then plan or spec.** Read the affected code so paths and the root-cause hypothesis are real. Then decide what the user will approve:
    - **Plan** (from `references/plan-templates.md`) for a Bug, or for a Task/Story with a clear description, at most three acceptance criteria and no design reference.
    - **Spec** (run the `ff-spec` skill) for a Feature with more than three acceptance criteria, a Figma reference, a description that needs assumptions filled in, or work spanning several apps or packages. The spec replaces the plan; append the plan template's "Wallet interactions required" and verification sections to it.
    - The user's words win: "先出 spec" / "write the spec first" forces `ff-spec`, "直接做" / "just do it" forces the plan.

    Either way the "Wallet interactions required" section is present, even when the answer is "none"; it decides whether verification can stay hermetic.
4. **Gate.** Post the plan and stop. "Go" / "Approved" moves on; requested edits mean revise, re-post, wait again; "hold on" means wait. Never post the plan and start coding in the same turn.
5. **Implement.** Create a `fix/…` or `feat/…` branch that carries `FW-NNNN`, then work the plan. When the work came with a spec, write the unit tests for its `AC-N` criteria first, from the spec rather than from the code you are about to write, and keep their assertions as you implement; adjust only imports and signatures. `code-quality` has the authoring rules; `implementing-figma-designs` covers UI passes. If an architectural decision comes up that the plan didn't cover, pause and revise the plan rather than expanding scope silently.
6. **Verify.** Run the static checks, then the hermetic e2e suite (`pnpm test:e2e:ci`, specs in `e2e/hermetic/`) with a new spec that walks the reproduction steps (bug) or the acceptance criteria (feature) against the stubbed backend. Only a flow that needs the real wallet iframe or real OAuth is walked instead in the user's Chrome over CDP, pausing for every wallet popup. Compare against Figma when there is a reference. The hermetic suite covers apps/web only; for apps/wallet, apps/dm or apps/chat run the app's vitest suite and, for UI flows, the Tier 2 walk, and state that in the report. Full procedure, prerequisites, report format and pitfalls: `references/browser-verification.md`.
7. **Close out.** Post the verification report, then suggest `create-pr` with the `FW-NNNN` key so it lands in the PR title. Updating the Jira issue with the PR link is the user's call; offer, don't do it unasked.

## Hard rules

- No code before the user approves the plan.
- Quote the issue; if the requirement is ambiguous, ask instead of guessing.
- Verification means evidence: commands run, output, screenshots in `.ff-task/FW-NNNN/verification/`. UI changes always get a browser walk, hermetic or CDP.
- When attached to the user's Chrome: open your own tab, never close their browser, never click through a wallet popup, never send mainnet transactions with real funds.
- Branch and PR title carry `FW-NNNN`. Commit and PR conventions live in `AGENTS.md`, the `commit` skill and `create-pr`.

## References

- `references/jira.md` — input parsing, Atlassian MCP fetch and fallback, Bug vs Feature classification, Figma link extraction.
- `references/plan-templates.md` — the Bug and Feature plan templates, the layer / restricted-pattern checks and the wallet-interaction checklist.
- `references/browser-verification.md` — hermetic e2e (Tier 1) setup and regression specs, the CDP walk in the user's Chrome (Tier 2), Figma comparison, cleanup, report format, pitfalls.

## Related skills

`ff-spec` writes the spec this skill implements when the issue is large or vague; `implementing-figma-designs` for UI work; `code-quality` while writing; `code-review-pr` before the PR; `create-pr` and `monitor-pr-ci` afterwards. Layer rules are in `docs/architecture.md`, i18n in `docs/i18n.md`.
