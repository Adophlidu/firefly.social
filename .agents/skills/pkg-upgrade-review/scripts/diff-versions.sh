#!/usr/bin/env bash
# Download two published versions of an npm package and show what changed between them.
#
# Usage: .agents/skills/pkg-upgrade-review/scripts/diff-versions.sh <package> <old-version> <new-version>
#   e.g. .agents/skills/pkg-upgrade-review/scripts/diff-versions.sh @isaacs/brace-expansion 5.0.0 5.0.1
#
# Both tarballs come from the registry configured for the package (`npm pack` reads the repo and
# user-level .npmrc, so @dimensiondev/* resolves to GitHub Packages with your token). They are
# extracted under node_modules/.cache/pkg-upgrade/<slug>/<version>/package and reused on the next run.
#
# Output, in order:
#   1. package.json diff (dependencies, exports, scripts)
#   2. file-list diff (added / removed files)
#   3. unified diff of the published JS/TS/d.ts, skipping source maps, tests and docs
#      (also saved to node_modules/.cache/pkg-upgrade/<slug>/<old>-to-<new>.diff)
#   4. direct import sites in apps/*, packages/*, workers/*
#   5. indirect importers: installed packages under node_modules that declare the package as a
#      dependency, with their import lines, plus `pnpm why`
set -euo pipefail

if [ $# -ne 3 ]; then
    echo "usage: $0 <package> <old-version> <new-version>" >&2
    exit 2
fi

pkg="$1"
old="$2"
new="$3"

cd "$(git rev-parse --show-toplevel)"

slug="$(printf '%s' "$pkg" | sed -e 's#^@##' -e 's#/#-#g')"
cache="node_modules/.cache/pkg-upgrade/$slug"
mkdir -p "$cache"

# Fetch one version into $cache/<version>/package unless it is already there.
fetch() {
    local version="$1" dir="$cache/$1" tgz
    if [ -d "$dir/package" ]; then
        echo "reusing $dir/package"
        return
    fi
    mkdir -p "$dir"
    echo "downloading $pkg@$version"
    tgz="$(npm pack "$pkg@$version" --pack-destination "$dir" --silent 2>/dev/null | tail -n1)"
    if [ -z "$tgz" ] || [ ! -f "$dir/$tgz" ]; then
        echo "failed to download $pkg@$version (check the registry in .npmrc and your ~/.npmrc token)" >&2
        exit 1
    fi
    tar xzf "$dir/$tgz" -C "$dir"
    rm -f "$dir/$tgz"
}

fetch "$old"
fetch "$new"

old_dir="$cache/$old/package"
new_dir="$cache/$new/package"

section() {
    printf '\n=== %s ===\n' "$1"
}

section "package.json: $old -> $new"
diff -u -L "$old/package.json" -L "$new/package.json" "$old_dir/package.json" "$new_dir/package.json" || true

section "file list"
diff -rq "$old_dir" "$new_dir" | sed -e "s#$old_dir#old#g" -e "s#$new_dir#new#g" || true

# Published source files worth diffing: code and type definitions, minus maps, tests and docs.
source_files() {
    (cd "$1" && find . -type f \( \
        -name '*.js' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.jsx' -o \
        -name '*.ts' -o -name '*.mts' -o -name '*.cts' -o -name '*.tsx' \) ) |
        grep -vE '\.map$|(^|/)(test|tests|__tests__|__mocks__|spec|docs?|examples?|benchmarks?)/|\.(test|spec)\.[cm]?[jt]sx?$' |
        sed 's#^\./##'
}

diff_file="$cache/$old-to-$new.diff"
: >"$diff_file"
{ source_files "$old_dir"; source_files "$new_dir"; } | sort -u | while IFS= read -r rel; do
    a="$old_dir/$rel"
    b="$new_dir/$rel"
    [ -f "$a" ] || a=/dev/null
    [ -f "$b" ] || b=/dev/null
    diff -uN -L "old/$rel" -L "new/$rel" "$a" "$b" >>"$diff_file" || true
done

section "source diff (saved to $diff_file)"
if [ -s "$diff_file" ]; then
    grep -c '^@@' "$diff_file" | sed 's/$/ hunk(s)/'
    cat "$diff_file"
else
    echo "no changes in published JS/TS files"
fi

# Regex-escape the package name for grep -E.
esc="$(printf '%s' "$pkg" | sed 's/[.]/\\./g')"
import_re="['\"]$esc(/[^'\"]*)?['\"]"

section "direct import sites (apps/*, packages/*, workers/*)"
grep -rnE "$import_re" apps packages workers \
    --include='*.ts' --include='*.tsx' --include='*.js' --include='*.jsx' --include='*.mjs' --include='*.cjs' \
    --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.next --exclude-dir=.output --exclude-dir=.turbo \
    2>/dev/null || echo "none"

section "workspace package.json entries"
grep -rn --include=package.json "\"$esc\"" apps packages workers package.json --exclude-dir=node_modules 2>/dev/null || echo "none"

section "indirect importers under node_modules"
if [ -d node_modules/.pnpm ]; then
    declarers="$(
        {
            find node_modules/.pnpm -mindepth 4 -maxdepth 4 -name package.json -path '*/node_modules/*'
            find node_modules/.pnpm -mindepth 5 -maxdepth 5 -name package.json -path '*/node_modules/@*/*/package.json'
        } 2>/dev/null | xargs grep -lE "\"$esc\"[[:space:]]*:" 2>/dev/null | grep -v "/node_modules/$pkg/package.json$" || true
    )"
    if [ -z "$declarers" ]; then
        echo "no installed package declares $pkg as a dependency"
    else
        printf '%s\n' "$declarers" | while IFS= read -r manifest; do
            dir="${manifest%/package.json}"
            name="$(node -p "require('./$manifest').name + '@' + require('./$manifest').version" 2>/dev/null || echo "$dir")"
            spec="$(node -p "const m=require('./$manifest');(m.dependencies||{})['$pkg']||(m.peerDependencies||{})['$pkg']||(m.optionalDependencies||{})['$pkg']||'?'" 2>/dev/null || echo '?')"
            echo "--- $name (declares $pkg: $spec) at $dir"
            grep -rnE "$import_re" "$dir" --include='*.js' --include='*.mjs' --include='*.cjs' --exclude-dir=node_modules 2>/dev/null | head -n 20 || true
        done
    fi
else
    echo "node_modules/.pnpm not found; run pnpm install first"
fi

section "pnpm why $pkg"
why="$(pnpm why "$pkg" 2>/dev/null | head -n 80 || true)"
printf '%s\n' "${why:-pnpm why found nothing (is the package installed?)}"
