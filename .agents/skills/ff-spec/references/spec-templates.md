# Spec artefact templates

The spec `ff-spec` writes. The `AC-N` ids are what tests, the browser walk and the review refer back to, so never renumber them once the user has seen the spec.

## spec.md — Feature

```markdown
# Spec — <FW-NNNN | slug>: <title>

## Assumptions & risks
- Assumption: <something inferred that changes the work if wrong>
- Risk: <blast radius / regression / unknown>

## Requirement summary
<one paragraph, plain language; quote the issue accurately>

## Acceptance criteria
- [ ] **AC-1** — <observable, testable behaviour>
- [ ] **AC-2** — <…>
<!-- edge / error / empty / loading paths from the completeness pass get their own AC-N rows -->

## Design reference
- Figma: <URL or "none">
- Visual checks: colour / spacing / font / copy items when UI-shaped, one per criterion they belong to

## Affected surface
- Primary: apps/web | apps/wallet | packages/<name> — <one-line why>
- Likely entry points: `path/to/file.tsx`, `path/to/other.ts`

## Task breakdown (ordered)
1. <sub-task — file(s) touched>
2. <sub-task>

## Open questions
- <ambiguities needing the user, or "none">
```

## spec.md — Bug

```markdown
# Spec — <FW-NNNN | slug>: <title>

## Symptom
<what is broken, quoting the reporter>

## Reproduction steps
1. ... → observed: ... | expected: ...

## Expected behaviour (the contract)
- [ ] **AC-1** — <what should happen, independent of the current buggy code; this is what the regression test asserts>
- [ ] **AC-2** — <related path or edge case the fix must also satisfy, if any>

## Affected surface
- Surface + likely entry points: `path/to/file.tsx:LINE`

## Hypothesised root cause
<short, grounded in reading the code>

## Task breakdown (ordered)
1. <sub-task>

## Open questions
- <or "none">
```

Assumptions & risks sit at the top of the Feature template on purpose: the approval gate leads with them so the reviewer looks at what matters instead of a wall of checkboxes.

## Completeness pass

Before finalising the criteria, go through this list and add an `AC-N` row for every path that applies. A path mentioned only in prose is a path nobody tests.

- Edge / boundary: empty input, max/min, very long, zero/one/many, duplicates, unicode.
- Error paths: network failure, rejected wallet signature, unauthorised, not-found, timeout.
- States for new UI: loading, empty, error, success.
- i18n: every user-visible string wrapped; plurals when counts are shown (`docs/i18n.md`).
- Mobile / responsive layout if the surface has one.
- a11y: focus, keyboard and labels on interactive elements.
- Non-functional: perf-sensitive paths, large lists, work that runs on every render.

Anything deliberately out of scope goes under "Open questions" or an explicit "Out of scope" note so the omission is a decision, not a gap.

## The spec is ready when

- Every criterion is observable and testable: a machine or a walkthrough can decide pass/fail.
- Every criterion has a stable `AC-N` id.
- The completeness pass was run; edge/error/state paths are AC rows or explicitly out of scope.
- Assumptions, risks and open questions are stated (or "none").
