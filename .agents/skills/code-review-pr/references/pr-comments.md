# Evaluating existing PR comments

Collect every comment on the PR, bot and human, then evaluate each one with local codebase context. You have the full source, the type system and the dependency graph; most commenters only saw the diff.

## Fetching

```bash
# Top-level reviews (review bodies)
gh api repos/{owner}/{repo}/pulls/{pr_number}/reviews \
  --jq '[.[] | select(.body != "") | {author: .user.login, is_bot: (.user.type == "Bot"), body: .body, state: .state, association: .author_association}]'

# Inline review comments (file:line annotations)
gh api repos/{owner}/{repo}/pulls/{pr_number}/comments \
  --jq '[.[] | {author: .user.login, is_bot: (.user.type == "Bot"), path: .path, line: .line, body: .body, association: .author_association}]'

# General PR comments (issue-level)
gh api repos/{owner}/{repo}/issues/{pr_number}/comments \
  --jq '[.[] | {author: .user.login, is_bot: (.user.type == "Bot"), body: .body, association: .author_association}]'
```

Detect bots with `user.type == "Bot"`, not a hardcoded username list. If there are no comments, note that in the report header and skip the rest.

## Verdicts

Skip empty approvals, CI status badges and pure formatting remarks. For each substantive comment:

| Verdict | Meaning | Action |
| --- | --- | --- |
| Confirmed | Identifies a real issue | Include in findings, tagged with the author |
| Enriched | Real issue, but the analysis is shallow or the proposed fix is wrong | Include with a better fix from your codebase knowledge |
| Noise | Not an issue given full context | List under "comment noise" with a one-line reason and a source citation |
| Already covered | Your own review found it | Cross-validate; raise the confidence to High |

Use the local advantages: trace data flow across files, run `pnpm typecheck`, check the layer hierarchy, run `pnpm why <pkg>` for dependency claims, reason about async lifecycles. When a comment is vague, dig into the source to confirm or refute it. When a comment misses context (for example a guard upstream), say why.

A comment-only finding you can neither confirm nor refute goes in at Low confidence with a note.

## Security comments

For vulnerability reports (Snyk, Dependabot, humans): check whether the vulnerable code path is reachable from Firefly's usage, whether the flagged version is the one actually resolved (not just present in `pnpm-lock.yaml`), and, for license findings, whether the package's license is compatible with the project.
