# Jira intake: parse, fetch, classify

Used by `resolve-jira-issue` (Step 1) and `ff-spec` (Step 1). This skill is read-only on Jira; nothing here writes back to the issue.

## Parse the input

| Input shape                                 | Extract                                               |
| ------------------------------------------- | ----------------------------------------------------- |
| `https://mask.atlassian.net/browse/FW-7406` | site `mask`, key `FW-7406`                            |
| `FW-7406` bare                              | key `FW-7406`; site defaults to `mask.atlassian.net`  |
| Any text containing `FW-NNNN`               | extract the key with `FW-\d+`                         |

Anything without an `FW-\d+` match is a free-text requirement, not a Jira issue.

## Fetch with the Atlassian MCP

If your harness exposes the Atlassian MCP tools:

1. `getAccessibleAtlassianResources` to resolve the cloud id for `mask.atlassian.net`.
2. `getJiraIssue` (some versions call it `get-issue-by-key`) with `{ cloudId, issueIdOrKey }`.

Pull at least: `issuetype.name`, `summary`, `description` (often ADF JSON; flatten it to text), `status.name`, `priority.name`, `labels`, `assignee`, `reporter`, attachments and comments. Read the comments; context and Figma links often live there.

## Fallback when the MCP is unavailable

Tell the user once:

> The Atlassian MCP isn't available in this session. Either paste the issue's title, description, acceptance criteria and any attachment/Figma links here, or enable the Atlassian MCP in your agent config and re-run.

Accept whichever they choose and continue. Don't ask again.

## Classify Bug vs Feature

Primary signal is `issuetype.name`:

| Jira issue type                            | Treat as                                                                          |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| `Bug`                                      | Bug                                                                               |
| `Task`, `Story`, `Sub-task`, `New Feature` | Feature                                                                           |
| `Improvement`                              | Usually Feature; Bug if the wording reads like "regression" or "incorrect behaviour" |
| `Epic`                                     | Too big for one plan; ask the user for a specific child issue                     |
| Anything else                              | Ask the user which mode to use                                                    |

Secondary signals, to confirm or break ties:

- Bug: "steps to reproduce", "expected vs actual", screenshots of breakage, reporter is QA, words like crash / wrong / broken / regression / fix.
- Feature: acceptance criteria, a Figma URL, reporter is PM, words like add / support / implement / new.

If the signals conflict, ask one clarifying question and proceed. Don't treat `Improvement` as Feature without reading the description.

## Figma links

Scan the description and comments for `figma.com` URLs. Parse `figma.com/design/:fileKey/...?node-id=:nodeId` and convert `-` to `:` in the node id before calling the Figma MCP `get_metadata` / `get_design_context` / `get_screenshot` tools. If the work is UI-shaped and no link exists, ask the user once for one (or for "no Figma, developer discretion").

## Housekeeping

- Quote the issue accurately when summarising; don't paraphrase requirements until they say something convenient.
- Convert relative dates in the issue ("today", "this week") to absolute dates when reporting back.
- Carry the `FW-NNNN` key into the branch name and PR title; CI checks the title.
