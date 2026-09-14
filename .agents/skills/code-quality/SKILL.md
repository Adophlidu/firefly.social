---
name: code-quality
description: Firefly conventions for comments, naming and avoiding over-abstraction, plus fixes for the lint rules CI fails on. Use when writing or refactoring code, or when pnpm lint reports an unfamiliar rule.
---

# Code Quality

The rules ESLint enforces are listed in `AGENTS.md`, layer rules in `docs/architecture.md`, i18n in `docs/i18n.md`. This skill covers what lint cannot check, and how to fix what it does.

## Checks

```bash
pnpm typecheck && pnpm lint                              # whole repo; Turbo caches per package
pnpm lint --filter=@dimensiondev/firefly-web              # one package
npx eslint apps/web/src/components/Foo.tsx                # one file
npx eslint . --fix --cache --cache-location .eslintcache  # apply every auto-fix
```

There is no husky or lint-staged setup. The `commit` skill runs typecheck and lint before committing.

## Fixing lint errors

Per-rule recipes are in [references/fix-lint.md](references/fix-lint.md). The common ones:

- Unused import: remove it. Unused variable or parameter: prefix with `_`.
- Floating promise: `void fn()` for fire-and-forget, otherwise `await`.
- Relative import: switch to `#/path/file.js`.
- Tailwind class order and import sort: auto-fixable.
- Conflicting Tailwind classes: `classNames` / `cn` merge with tailwind-merge, so the later class wins. One call must not emit two classes for the same CSS property under conditions that can both be true. Make the conditions mutually exclusive, or pass the deliberate override as a separate later argument. Never rely on object-key order.

## Comments

English only. Default to no comment: the code should explain itself through names and structure. Comment when the why is non-obvious: a hidden constraint, a workaround for a specific upstream bug, behavior that would surprise a reader.

```typescript
// ✅ explains a non-obvious choice
// Lens requires the address lowercased; their indexer rejects EIP-55 checksums.
const lensAddress = address.toLowerCase();

// ❌ restates the code
// Set isLoading to false
setIsLoading(false);

// ❌ references the current task; belongs in the PR description
// Added to fix FW-1234, used by the new compose flow
```

Don't commit commented-out code; git history keeps it.

## Principles

- Single responsibility: a low-level function does one thing; compose at the call site. A function that fetches, sets state, toasts and tracks analytics is four functions.
- No premature abstraction: three similar lines beat a helper with one call site. Don't design for hypothetical requirements, and don't bundle clean-up into a bug fix.
- No defensive code for impossible states: trust the type system and framework guarantees. Validate at system boundaries (user input, external APIs), not between internal functions.
- Naming: booleans `is` / `has` / `should` / `can`; event handlers `handle*`; async actions are verbs (`fetchProfile`, `publishPost`); components PascalCase and wrapped as `memo(function Name(props) { ... })` when non-trivial.

## Related

- `code-review-pr` applies the same rules from the reviewer's side.
