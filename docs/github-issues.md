# GitHub issue types

Product backlog lives in Jira (`FW`). Use GitHub issues for engineering audits, investigations, execution plans, repo tasks, and period notes. Templates are in `.github/ISSUE_TEMPLATE/`.

## Pick a type

| Type           | Title prefix      | When                                                       | Spawns                         |
| -------------- | ----------------- | ---------------------------------------------------------- | ------------------------------ |
| Investigation  | `investigate(…):` | Research / baseline / attribution that unlocks a decision  | `plan:` / `feat:` / `fix:`     |
| Audit          | `audit(…):`       | Walkthrough or data audit with ranked findings             | `plan:` (required for PR work) |
| Execution plan | `plan(…):`        | PR work packages from an audit or investigation            | PRs                            |
| Feature / task | `feat(…):`        | One shippable change                                       | PR                             |
| Bug            | `fix(…):`         | One defect with repro                                      | PR                             |
| Tracking       | `tracking:`       | Epic / progress board — links only, no pasted child bodies | —                              |
| Notes          | `notes(…):`       | Period changelog; **close after posting**                  | leftover `feat:` / `fix:`      |
| QA checklist   | `qa:`             | Regression checklist for a merged change set               | follow-up `fix:`               |

Relationship:

```text
investigate ─┐
audit ───────┼─► plan ─► feat / fix (PRs)
             └─► tracking (checkboxes + links)
notes / qa are independent; close when done
```

## Rules

- **English** in titles and bodies (comments may be Chinese).
- Put a **meta strip** at the top (Surface / Parent / Goal / Out of scope) before the long write-up.
- An **audit** lists findings and directions; it does **not** write PR-A / PR-B steps — open a `plan:` for that.
- A **tracking** issue links children; it does not copy their full text.
- Multi-bug walkthroughs are an **audit** (or many `fix:` issues), not one mega-`fix:`.
- Prefer labels `type:investigate`, `type:audit`, `type:plan`, `type:tracking`, `type:notes`, `type:qa` plus existing domain labels (`bug`, `security`, `perf`, …).

## Title examples

```text
investigate(web): real-user GA baseline excl. Direct & /event
audit(seo): Search Console firefly.social (2026-11-11)
plan(web): noindex junk URLs, then unpause crawl (#11856)
feat(web): new posts indicator pill on mobile timeline
fix(chat): HTML preview fails
tracking: Web experience & growth (2026-11)
notes(chat): updates 2026-11-06 / 11-09
qa: modal shell + menus (2026-10-26)
```
