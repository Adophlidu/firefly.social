#!/usr/bin/env bash
# Report-only scan of the files changed since a base ref.
#
# Usage: .agents/skills/code-review-pr/scripts/check-diff.sh [base-ref]   (default: origin/main)
# Scans everything changed since the merge base with that ref: commits, staged, unstaged and untracked files.
#
# Prints one line per finding as `file:line: <rule>: <text>` and always exits 0.
# It is a report for the reviewer, not a gate: read every hit in context.
#
# Rules (see references/firefly-patterns.md and the rules/ directory for the ESLint sources):
#   accidental-file      .DS_Store, .env*, .eslintcache, node_modules/ committed
#   package-layer        cross-package import forbidden by rules/eslint-package-layer-boundaries.mjs
#   app-layer            apps/web in-app import forbidden by rules/eslint-import-architecture-zones.mjs
#   relative-import      `../` import inside apps/* (use the #/ alias)
#   classnames           clsx/classnames import or template-literal className in apps/web
#   next-shim            next/image, next/link, next/dynamic imported directly in apps/web outside src/esm/
#   next-use-router      useRouter imported from next/navigation in apps/web (use @bprogress/next)
#   forbidden-ui-package react-native, tamagui, @tamagui/*, @dimensiondev/rn-ui (architecture test forbids them)
#   envs-app-boundary    an app importing another app's @dimensiondev/envs/<app> entry
#   wagmi-lazy-boundary  raw import('#/configs/wagmiClient.js' | '#/configs/appkit.js') outside configs/wagmiClientLoader.ts
#
# Lines that are type-only imports or covered by `eslint-disable-next-line` / `eslint-disable-line` are skipped.
set -euo pipefail

base="${1:-origin/main}"
cd "$(git rev-parse --show-toplevel)"

if ! git rev-parse --verify --quiet "${base}^{commit}" >/dev/null; then
    echo "check-diff: unknown base ref '$base' (try: git fetch origin)" >&2
    exit 0
fi

# Layer map, mirrored from rules/eslint-package-layer-boundaries.mjs.
LAYER_BASE="enums"
LAYER_0="utils types assets client-tools design md5 perps short-link"
LAYER_1="constants envs exception-tracker hooks iframe-bridge markup native-bridge orb-chat singleton-modal"
LAYER_1_5="auth miniapps ui web3"

# Join the given package names into a regex alternation, dropping $1 (the package itself).
alternation() {
    local self="$1" out="" name
    shift
    for name in "$@"; do
        [ "$name" = "$self" ] && continue
        out="${out:+$out|}$name"
    done
    printf '%s' "$out"
}

# Print every line of $file matching the extended regex $re as `file:line: rule: text`.
# Skips type-only imports and lines the author explicitly exempted with an eslint-disable comment.
# Regexes use bracket expressions ([(], [.], [{]) instead of backslash escapes because awk -v
# re-processes escapes and macOS awk has no \< \> word boundaries.
scan() {
    local re="$1" file="$2" rule="$3"
    awk -v re="$re" -v file="$file" -v rule="$rule" '
        prev ~ /eslint-disable-next-line/ { prev = $0; next }
        $0 ~ re && $0 !~ /eslint-disable-line/ && $0 !~ /^[[:space:]]*import[[:space:]]+type[[:space:]]/ {
            line = $0
            sub(/^[[:space:]]+/, "", line)
            print file ":" NR ": " rule ": " line
        }
        { prev = $0 }
    ' "$file" || true
}

scan_file() {
    local file="$1" pkg forbid re

    # 1. Files that should never be committed (checked for every path, not only source files).
    case "$file" in
        *.DS_Store | .env | .env.[!e]* | */.env | */.env.[!e]* | .eslintcache | */.eslintcache | node_modules/* | */node_modules/*)
            echo "$file:1: accidental-file: should not be committed"
            return
            ;;
    esac

    # Everything below is about imports, so only look at JS/TS source.
    case "$file" in
        *.ts | *.tsx | *.mts | *.cts | *.js | *.jsx | *.mjs | *.cjs) ;;
        *) return ;;
    esac
    [ -f "$file" ] || return

    # 2. Cross-package layer boundaries (packages/<name>/src).
    case "$file" in
        packages/*/src/*)
            pkg="${file#packages/}"
            pkg="${pkg%%/*}"
            forbid=""
            case " $LAYER_BASE " in
                *" $pkg "*) forbid="$(alternation "$pkg" $LAYER_0 $LAYER_1 $LAYER_1_5)" ;;
            esac
            case " $LAYER_0 " in
                *" $pkg "*) forbid="$(alternation "$pkg" $LAYER_0 $LAYER_1 $LAYER_1_5)" ;;
            esac
            case " $LAYER_1 " in
                *" $pkg "*) forbid="$(alternation "$pkg" $LAYER_1 $LAYER_1_5)" ;;
            esac
            if [ -n "$forbid" ]; then
                scan "['\"]@dimensiondev/($forbid)(/|['\"])" "$file" "package-layer"
            fi
            ;;
    esac

    # 3. apps/web in-app layers (store -> providers/services -> hooks -> components/modals/app).
    forbid=""
    case "$file" in
        apps/web/src/store/*) forbid="components|hooks|modals|app" ;;
        apps/web/src/providers/* | apps/web/src/services/*) forbid="components|hooks|modals" ;;
        apps/web/src/hooks/*) forbid="components|modals" ;;
    esac
    if [ -n "$forbid" ]; then
        scan "['\"][@#]/($forbid)/" "$file" "app-layer"
    fi

    # 4. Relative parent imports in apps (ESLint no-relative-import-paths; packages are not covered).
    case "$file" in
        apps/*) scan "(from|import|require[(])[[:space:]]*[(]?['\"][.][.]/" "$file" "relative-import" ;;
    esac

    # 5. Class names in the apps: classNames from @dimensiondev/utils/classNames only.
    #    `#/lib/utils.js` was apps/wallet's shadcn `cn`; it no longer exists in any app.
    case "$file" in
        apps/*/src/*)
            scan "['\"](clsx|classnames)['\"]" "$file" "classnames"
            scan "className=[{]\`" "$file" "classnames"
            scan "['\"]#/lib/utils[.]js['\"]" "$file" "classnames"
            ;;
    esac

    # 6. Next.js shims and the progress-bar router (apps/web only; the ESM shims live in src/esm/).
    case "$file" in
        apps/web/src/esm/*) ;;
        apps/web/*)
            scan "['\"]next/(image|link|dynamic)([.]js)?['\"]" "$file" "next-shim"
            scan "import[[:space:]]*[{]([^}]*[^A-Za-z0-9_])?useRouter([^A-Za-z0-9_][^}]*)?[}][[:space:]]*from[[:space:]]*['\"]next/navigation" "$file" "next-use-router"
            ;;
    esac

    # 7. Packages the architecture test forbids anywhere in the repo.
    scan "['\"](react-native|tamagui|@tamagui/[^'\"]*|@dimensiondev/rn-ui)(/[^'\"]*)?['\"]" "$file" "forbidden-ui-package"

    # 8. Each app uses its own @dimensiondev/envs entry (rules/eslint-envs-app-boundaries.mjs).
    forbid=""
    case "$file" in
        apps/web/*) forbid="wallet|dm" ;;
        apps/wallet/*) forbid="web|dm" ;;
        apps/dm/*) forbid="web|wallet" ;;
    esac
    if [ -n "$forbid" ]; then
        scan "['\"]@dimensiondev/envs/($forbid)(/|['\"])" "$file" "envs-app-boundary"
    fi

    # 9. The wallet stack stays lazy behind configs/wagmiClientLoader.ts (rules/eslint-wallet-stack-lazy-boundary.mjs).
    case "$file" in
        apps/web/src/configs/wagmiClientLoader.ts) ;;
        apps/web/src/*) scan "import[(]['\"]#/configs/(wagmiClient|appkit)[.]js['\"][)]" "$file" "wagmi-lazy-boundary" ;;
    esac
}

# Committed, staged and unstaged changes since the merge base, plus untracked files, so the
# script works before a commit exists (create-pr runs it on the working tree).
merge_base="$(git merge-base "$base" HEAD 2>/dev/null || echo "$base")"
changed="$({ git diff --name-only --diff-filter=ACMR "$merge_base"; git ls-files --others --exclude-standard; } | sort -u)"
if [ -z "$changed" ]; then
    echo "check-diff: no changed files against $base"
    exit 0
fi

findings="$(
    printf '%s\n' "$changed" | while IFS= read -r file; do
        [ -n "$file" ] && scan_file "$file"
    done
)"

count=0
if [ -n "$findings" ]; then
    printf '%s\n' "$findings"
    count="$(printf '%s\n' "$findings" | wc -l | tr -d ' ')"
fi
echo "check-diff: $count finding(s) in $(printf '%s\n' "$changed" | wc -l | tr -d ' ') changed file(s) against $base"
exit 0
