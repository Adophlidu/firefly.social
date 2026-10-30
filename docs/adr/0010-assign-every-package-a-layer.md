# Assign every workspace package a layer, with `enums` as a base tier

- Status: accepted
- Date: 2026-09-14
- Related: 0005 (Layer 1.5 for `@dimensiondev/ui`), 0007, 0008, 0009

## Context

`rules/eslint-package-layer-boundaries.mjs` enforced layers for 15 of the 22 workspace packages. `auth`, `design`, `enums`, `md5`, `miniapps`, `short-link` and `web3` had no layer, so ESLint did not constrain what they import or who imports them, and `docs/architecture.md` listed them as "not yet assigned". Layer 0 also had explicit configs only for `utils` and `types`; `assets`, `ai-client-tools` and `perps` were listed but not linted.

Their actual import graph:

| Package                       | Imports from the workspace              | Imported by (packages)                                           |
| ----------------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| `enums`                       | nothing                                 | `constants`, `envs`, `markup`, `miniapps`, `ui`, `utils`, `web3` |
| `design`, `md5`, `short-link` | nothing                                 | nothing                                                          |
| `auth`                        | `native-bridge` (Layer 1), `utils`      | nothing                                                          |
| `miniapps`                    | `constants` (Layer 1), `enums`, `utils` | nothing                                                          |
| `web3`                        | `constants` (Layer 1), `enums`, `utils` | `ui`                                                             |

`enums` cannot be Layer 0: `utils` (Layer 0) imports it, and Layer 0 packages may not import each other. `auth`, `miniapps` and `web3` cannot be Layer 1: they import `constants` or `native-bridge`, which are Layer 1 siblings.

## Decision

1. Add a **base** tier containing only `@dimensiondev/enums`. It imports nothing from the workspace and every layer may import it.
2. `design`, `md5` and `short-link` join **Layer 0**. Every Layer 0 package now gets a lint config (they may import base only).
3. `auth`, `miniapps` and `web3` join **Layer 1.5** next to `ui`. Layer 1.5 packages may import base, Layer 0 and Layer 1, and each other; only apps depend on them. The Tailwind-only restriction from ADR 0005 still applies to `ui` specifically and is not enforced by this rule.
4. `docs/architecture.md` mirrors the arrays in the rule file, and `.github/scripts/validate-agent-config.mjs` fails when they disagree or when a package appears in neither.

## Consequences

- Every package has an enforced boundary; "unassigned" no longer exists.
- Adding a package means adding it to one `LAYER_*` array and to the doc, in the same PR.
- Moving `web3`, `auth` or `miniapps` down to Layer 1 would require removing their `constants` / `native-bridge` imports first; that is a refactor, not a config change.
