#!/usr/bin/env bash
# Collects the facts a test hand-off prompt needs and creates the hand-off directory.
#
# Usage: .agents/skills/test-handoff/scripts/collect-changes.sh [base-ref]
#
# Scope, in order:
#   worktree  uncommitted changes (staged, unstaged, untracked) against HEAD, when there are any;
#   pr        otherwise the open PR of the current branch: its commits since the merge base with the PR's base branch;
#   branch    otherwise the branch's commits since the merge base with base-ref (default origin/main).
# Prints a plain-text report and always exits 0. `scope: none` means there is nothing to hand off.
#
# The hand-off directory lives under the git common dir (shared by every worktree, never committed):
#   <git-common-dir>/test-handoff/<id>/{prompt.md,report.md}
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
root="$(pwd)"
branch="$(git branch --show-current || true)"
branch="${branch:-detached}"
head="$(git rev-parse --short HEAD)"
base="${1:-origin/main}"
pr_json=""

if [ -n "$(git status --porcelain)" ]; then
    scope="worktree"
    from="HEAD"
else
    if [ "$branch" != "detached" ] && command -v gh >/dev/null 2>&1; then
        pr_json="$(gh pr view --json number,title,url,state,baseRefName,headRefOid,body 2>/dev/null || true)"
    fi
    if [ -n "$pr_json" ] && [ "$(printf '%s' "$pr_json" | jq -r .state)" = "OPEN" ]; then
        scope="pr"
        base="origin/$(printf '%s' "$pr_json" | jq -r .baseRefName)"
        git fetch -q origin "${base#origin/}" 2>/dev/null || true
    else
        scope="branch"
        pr_json=""
    fi
    if ! git rev-parse --verify --quiet "${base}^{commit}" >/dev/null; then
        echo "collect-changes: unknown base ref '$base' (try: git fetch origin)" >&2
        exit 0
    fi
    from="$(git merge-base "$base" HEAD)"
fi

changed="$( {
    git diff --name-only "$from"
    git ls-files --others --exclude-standard
} | sort -u)"

if [ -z "$changed" ]; then
    echo "scope: none (clean working tree, no open PR and no commits ahead of $base)"
    exit 0
fi

id="$(printf '%s' "$branch" | tr -c 'a-zA-Z0-9-' '-' | sed 's/--*/-/g; s/-$//')-$(date +%Y%m%d-%H%M%S)"
common_dir="$(cd "$(git rev-parse --git-common-dir)" && pwd)"
handoff_dir="$common_dir/test-handoff/$id"
mkdir -p "$handoff_dir"

echo "== hand-off"
echo "scope:       $scope"
echo "id:          $id"
echo "dir:         $handoff_dir"
echo "prompt:      $handoff_dir/prompt.md"
echo "report:      $handoff_dir/report.md"
echo
echo "== repo"
echo "worktree:    $root"
echo "branch:      $branch"
echo "head:        $head"
if [ "$scope" = "worktree" ]; then
    echo "diff:        uncommitted changes against HEAD"
else
    echo "base:        $base ($(git rev-parse --short "$from"))"
fi
if [ -n "$pr_json" ]; then
    echo
    echo "== pull request"
    printf '%s' "$pr_json" | jq -r '"#\(.number) \(.title)\n\(.url)\nhead on GitHub: \(.headRefOid[0:10])"'
    remote_head="$(printf '%s' "$pr_json" | jq -r .headRefOid)"
    if [ "$remote_head" != "$(git rev-parse HEAD)" ]; then
        echo "warning: local HEAD differs from the PR head; push or pull before handing off"
    fi
    echo
    echo "-- PR body"
    printf '%s' "$pr_json" | jq -r .body
fi
if [ "$scope" != "worktree" ]; then
    echo
    echo "== commits ($base..HEAD)"
    git log --oneline "$from..HEAD" || true
fi
echo
echo "== working tree status"
git status --short
echo
echo "== diff stat"
git diff --stat "$from" | tail -n 40
echo
echo "== untracked files"
git ls-files --others --exclude-standard
echo
echo "== changed files by area"
printf '%s\n' "$changed" | awk -F/ '
    /^(apps|packages|workers)\// { count[$1 "/" $2]++; next }
    { count[$1]++ }
    END { for (a in count) printf "%-36s %d\n", a, count[a] }
' | sort
echo
echo "== hints"
printf '%s\n' "$changed" | grep -E '^apps/web/src/app/' | sed 's/^/route file: /' || true
printf '%s\n' "$changed" | grep -E '^e2e/' | sed 's/^/e2e file: /' || true
printf '%s\n' "$changed" | grep -E '(\.test|\.spec)\.tsx?$' | sed 's/^/test file: /' || true
printf '%s\n' "$changed" | grep -E '(^|/)(locales|i18n)/' | head -n 5 | sed 's/^/i18n file: /' || true
printf '%s\n' "$changed" | grep -E '^packages/envs/' | sed 's/^/env schema: /' || true
exit 0
