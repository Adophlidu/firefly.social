# gh queries for monitor-pr-ci

All commands are plain `gh` / `git`; they work in any harness. Replace `{owner}`, `{repo}` and `<PR>`.

## Resolving the PR

```bash
# PR for the current branch (when no argument was given)
gh pr list --head "$(git branch --show-current)" --json number --jq '.[0].number'

# owner/repo from the local checkout (when the argument was a bare number)
gh repo view --json owner,name --jq '"\(.owner.login)/\(.name)"'

# PR state; stop the loop on CLOSED or MERGED
gh pr view <PR> --json state --jq '.state'
```

## The four per-iteration queries

Run all four on every iteration, in parallel where you can. Each returns something the others do not: `gh pr checks` is the only source of CI status, `gh pr view --json reviews` returns PR-level reviews but not inline file comments, the REST comments endpoint is the only way to read inline comments, and the GraphQL query is the only way to get thread node IDs and resolution state. New comments can arrive at any time, so a query skipped "because last time was empty" silently drops feedback.

```bash
# 1. CI check status
gh pr checks <PR> --json bucket,name,state,link,startedAt,completedAt,workflow

# 2. PR-level reviews and general comments
gh pr view <PR> --json state,reviews,comments,reviewDecision,url

# 3. Inline review comments (file:line annotations)
gh api repos/{owner}/{repo}/pulls/<PR>/comments \
  --jq '.[] | {user: .user.login, body: .body, path: .path, line: .original_line, created_at: .created_at}'

# 4. Review threads with node IDs and resolution state (GraphQL)
gh api graphql -f query='
query($owner: String!, $repo: String!, $pr: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $pr) {
      id
      reviewThreads(first: 100) {
        nodes {
          id
          isResolved
          isOutdated
          path
          line
          startLine
          diffSide
          comments(first: 20) {
            nodes {
              id
              databaseId
              body
              author { login }
              createdAt
            }
          }
        }
      }
    }
  }
}' -f owner="{owner}" -f repo="{repo}" -F pr=<PR>
```

Keep only threads with `isResolved: false`. Skip threads whose last comment is from the current `gh` user (`gh api user --jq .login`); those were already answered.

### REST fallback when GraphQL fails

Token permission problems sometimes break the GraphQL query. Fall back to REST for reading inline comments and their reply chains:

```bash
gh api repos/{owner}/{repo}/pulls/<PR>/comments \
  --jq '.[] | {id: .id, body: .body, path: .path, line: .original_line, user: .user.login, in_reply_to_id: .in_reply_to_id, created_at: .created_at}'
```

REST can read and reply to comments but cannot resolve threads; GitHub exposes resolution only through GraphQL. When running on the fallback, skip the resolve step and tell the user at the end that threads must be resolved by hand.

## Status summary shape

Print one summary per iteration so the user can follow along:

```
[Check 3/30]

CI Status:
| Check       | Status  | Duration |
|-------------|---------|----------|
| typecheck   | pass    | 2m04s    |
| eslint      | pending | -        |
| test        | pass    | 1m12s    |
| code-health | pass    | 1m30s    |
| validate    | pass    | 0m02s    |
| publish     | pass    | 0m02s    |

Unresolved threads: 2
- apps/web/src/components/Foo.tsx:42 (@reviewer): "Consider memoizing this"
- packages/utils/src/format.ts:15 (@reviewer): "This should handle null case"
```

`gh pr checks` states map to: failed (`FAILURE`, `ERROR`, `CANCELLED`, `TIMED_OUT`), pending (anything still queued or in progress), passed (`SUCCESS`).

## Reading a failed run's log

The check's `link` looks like `https://github.com/{owner}/{repo}/actions/runs/<RUN_ID>/job/<JOB_ID>`. Use that exact run:

```bash
gh run view <RUN_ID> --log-failed 2>&1 | tail -200
```

## Replying to a thread

Reply to the thread's first comment using its `databaseId` (from the GraphQL query) or `id` (from REST):

```bash
gh api --method POST \
  repos/{owner}/{repo}/pulls/<PR>/comments/<comment_database_id>/replies \
  -f body='Fixed: <what changed and why>'
```

For a question that needs no code change, the body is the answer. Keep replies short.

## Resolving a thread (GraphQL only)

```bash
gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}' -f threadId="<THREAD_NODE_ID>"
```

`THREAD_NODE_ID` is the `id` of the `reviewThreads` node, not a comment id.

## Requesting re-review

```bash
gh pr edit <PR> --add-reviewer <reviewer1>,<reviewer2>
```

If that does not trigger a new review request (it is a no-op for reviewers who already reviewed), use the REST endpoint:

```bash
gh api --method POST \
  repos/{owner}/{repo}/pulls/<PR>/requested_reviewers \
  -f 'reviewers[]=reviewer1' -f 'reviewers[]=reviewer2'
```

## Final report shape

```
All CI checks passed. All review threads resolved.

CI:
| Check       | Status | Duration |
|-------------|--------|----------|
| typecheck   | pass   | 2m04s    |
| eslint      | pass   | 1m45s    |
| test        | pass   | 1m12s    |
| code-health | pass   | 1m30s    |
| validate    | pass   | 0m02s    |
| publish     | pass   | 0m02s    |

Review threads: 5 resolved, 0 remaining
PR: <URL>
Status: Ready for re-review / Ready to merge
```

## Error handling

Per-thread failures (reply, resolve, re-review request) are non-blocking: log a warning with the thread's path and line and move on. The code fix is still committed and pushed, so the reviewer sees it either way.

Abort the loop only when `gh` is not authenticated, the PR does not exist, or the PR is closed or merged.
