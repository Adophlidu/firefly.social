---
name: ff-spec
description: Turns a Firefly Jira issue or free-text requirement into a spec with numbered acceptance criteria, assumptions, affected surface and task breakdown. Use when asked to break a requirement down, or when resolve-jira-issue needs a spec.
---

# ff-spec: requirement to spec

Turn a raw ask into a testable spec and nothing else: no tests, no implementation, no branch. Useful on its own when the requirement is still being aligned, and as the planning step of `resolve-jira-issue` for larger features.

## Input

- A Jira URL or `FW-NNNN` key, or a free-text requirement.
- Optionally a `figma.com` URL as the design reference.

## Output

One `spec.md` following the matching template in `references/spec-templates.md`: assumptions and risks first, requirement summary, acceptance criteria with stable `AC-N` ids, design reference, affected surface, ordered task breakdown, open questions. Post it in the conversation; also write it to `.ff-task/<FW-NNNN or slug>/spec.md` (git-ignored) so a later step can read it.

Finish with a short summary: key, Bug or Feature, the top assumptions and risks, and any open questions that need the user before implementation.

## Steps

1. **Intake.** If the argument contains `FW-\d+`, fetch the issue with the Atlassian MCP `getJiraIssue` tool, comments included; otherwise treat the text as the requirement. Parsing, fetch details and the fallback when the MCP is unavailable are in the `resolve-jira-issue` skill's `references/jira.md`.
2. **Classify** Bug vs Feature with the table in that same file. In free-text mode infer from the wording. One clarifying question at most, and only when genuinely ambiguous.
3. **Design reference.** Use the explicit Figma URL if given, else any `figma.com` link in the issue, else ask once if the work is UI-shaped. Pull the node with the Figma MCP `get_metadata` / `get_design_context` / `get_screenshot` tools (node id from the URL, `-` converted to `:`) and list the visual checks it implies.
4. **Explore, then write.** Read the affected code so entry points and the root-cause hypothesis are real (spawn a read-only sub-agent for unfamiliar areas if your harness has one). Use the matching template.
5. **Completeness pass.** Walk the list in the reference and add an `AC-N` row for every edge, error, state, i18n, responsive and a11y path that applies. Out-of-scope items are written down as such.

## Hard rules

- Quote requirements accurately; don't paraphrase them into something more convenient.
- Every criterion is observable and testable and has an `AC-N` id; never renumber after the user has seen the spec.
- Spec only. Stop after the spec is written.
- Convert relative dates ("today") to absolute dates when summarising.

## References

- `references/spec-templates.md` — Feature and Bug templates, the completeness pass, definition of done.
- `resolve-jira-issue` → `references/jira.md` — Jira parsing, fetch, fallback, classification.

## Related skills

`resolve-jira-issue` calls this skill for features with several acceptance criteria, a design or a vague description, then implements against the spec; `implementing-figma-designs` describes how the design reference is used later.
