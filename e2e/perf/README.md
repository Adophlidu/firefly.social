# Feed performance measurements

`measure.mjs` drives Chrome with Playwright + CDP against a running apps/web and prints one JSON object. It is not a test and is not run in CI: use it to compare two builds (before/after a change, or `main` vs a branch) on the same machine.

```bash
pnpm perf:measure                                   # every scenario against http://localhost:3000
pnpm perf:measure --scenario idle,video             # a subset
pnpm perf:measure --base http://localhost:3013 --scenario prefetch --cycles 6 --screens 15
```

## Setup

- A running apps/web: `pnpm --filter @dimensiondev/firefly-web dev`, or `next build && next start` for `prefetch` (`next dev` never prefetches, so that scenario reads 0 there).
- System Chrome is used when installed; otherwise run `npx playwright install chromium` once.
- If the local env enables the test-deployment key gate (`NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE`), the script sets the `firefly_dev_key` cookie from `FIREFLY_DEV_KEY` (environment variable or `apps/web/.env.local`). Without it every page is the 401 key form.
- In a fresh worktree, run `pnpm packages:build` and `pnpm --filter @dimensiondev/firefly-web exec lingui compile` first, or the pages fail to compile.
- Runs are signed out. The signed-in request storms (#12304, #12305) need a session this script does not create.

## Scenarios

| Scenario   | What it does                                                                                                                                                                         | Numbers                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `scroll`   | `/posts`, forced GC, scroll `--screens` screens, forced GC                                                                                                                           | `JSEventListeners`, DOM nodes, JS heap before/after                                |
| `cycles`   | `--cycles` client-side cycles through `/posts`, `/trades`, `/predictions`, `/explore/prediction/trending`, `/perpetuals/BTC`, `/events` via `window.next.router.push`, GC after each | per-cycle samples and least-squares `slopePerCycle`; `sameDocument` must be `true` |
| `idle`     | `/posts` and `/predictions`, 20 s settle, 10 s idle                                                                                                                                  | `rafPerSec`, `recalcStylePerSec`                                                   |
| `video`    | `/posts` 30 s settle, 30 screens of scrolling, 30 s still                                                                                                                            | requests and MB for `m3u8`/`.ts`/`.m4s`/`.mp4` per phase                           |
| `prefetch` | `/posts`, `/trades`, `/predictions`, 40 scroll steps each                                                                                                                            | `_rsc` requests and the top route groups                                           |

## Reading the numbers

- Compare against a baseline taken minutes earlier on the same machine and network; absolute values move with feed content and network.
- `video` depends on what the feed shows that day; check `videosSeen` before comparing MB.
- Reference points from #12289 (signed out): listener slope target < 1k/cycle, DOM slope < 500/cycle, heap slope < 1 MB/cycle, idle recalc < 1/s on `/posts`, RSC prefetch < 10/min.
