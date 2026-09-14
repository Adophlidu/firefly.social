# Browser verification

Used by `resolve-jira-issue` (Step 6). The agent drives the verification and reports evidence; the user only steps in for wallet popups.

Two tiers exist. Default to Tier 1. Use Tier 2 only for the steps that the plan's "Wallet interactions required" section (or a real OAuth login) makes impossible to stub.

| Tier           | Command                                                                      | Specs           | Browser                             | Session                                  | Reproducible in CI |
| -------------- | ---------------------------------------------------------------------------- | --------------- | ----------------------------------- | ---------------------------------------- | ------------------ |
| 1, hermetic    | `pnpm test:e2e:ci` (`playwright.hermetic.config.ts`)                         | `e2e/hermetic/` | fresh Chromium spawned by Playwright | seeded via localStorage, backend stubbed | yes                |
| 2, CDP-attached | `pnpm test:e2e` (`playwright.config.ts`) or your harness's browser tool      | `e2e/*.spec.ts` | the user's running Chrome           | their real login and wallet extension    | never; local only  |

## Static checks first

Run typecheck, lint and the unit tests scoped to the affected package before booting a browser. Fix failures before continuing, except pre-existing ones: a failure that also reproduces on `origin/main` (the failing file is untouched by the diff) is out of scope. Don't fix unrelated code and don't let it block the browser walk; record it as a named caveat in the report.

## Tier 1: hermetic Playwright (default)

### One-time setup

```bash
npx playwright install chromium
```

`.npmrc` sets `ignore-scripts=true`, so Playwright browsers are not downloaded with dependencies.

### How it works

`e2e/hermetic/fixtures.ts` exports `test` and `expect`. Its `context` fixture seeds `localStorage['firefly-state']` with a fake Firefly session (built by `e2e/hermetic/seedFireflySession.ts`) before any page script runs, so apps/web boots logged-in and wallet-authorized without OAuth, an extension or the wallet iframe. It also stubs the always-on session-gated backend calls. Every other endpoint the flow reads you stub yourself with `context.route(...)` / `page.route(...)`. Override the seed per test with `test.use({ seed: { profileId: '...' } })`.

The config boots `apps/web` on :3000 itself. With a dev server already running, `FF_E2E_EXTERNAL_SERVER=1 pnpm test:e2e:ci` reuses it (`FF_E2E_BASE_URL` if it isn't on :3000).

### Writing the regression spec

- Bug: one spec at `e2e/hermetic/<key-or-slug>.spec.ts` that walks the reproduction steps and asserts the fixed behaviour. It must fail before the fix and pass after; if there is any doubt, run it once against the pre-fix code.
- Feature: one spec per acceptance criterion with a user-visible flow; write them from the spec or plan before the implementation when you can.
- Evidence: `page.screenshot({ path: '.ff-task/<key>/verification/<NN>-<slug>.png' })` at each meaningful step. Playwright also keeps a screenshot and trace for failures under `test-results/`.
- Run one file with `pnpm test:e2e:ci e2e/hermetic/<file>.spec.ts`; run the whole suite once before reporting.

### What Tier 1 cannot do

- The real wallet iframe (Privy), MetaMask popups, signatures, transactions.
- Real OAuth logins (X, Farcaster, Lens, Bluesky).
- Requests the Next.js server makes on its own (server-side fetches to the backend): `context.route` only sees browser requests. Assert what the page renders, or cover that path with a unit test.
- The seeded session is apps/web's `firefly-state`; a flow in `apps/wallet` (:3001) needs its own stubs, and if it needs the wallet itself it is Tier 2.

A criterion that needs one of these goes to Tier 2. Every other criterion in the same plan still gets a hermetic spec.

## Tier 2: the user's Chrome over CDP (exception)

Verification attaches to the user's already-running Chrome over the Chrome DevTools Protocol (CDP). That Chrome is already logged into Firefly and has the wallet extension, which is what auth- and wallet-gated flows need. Nothing here spawns a fresh Chromium, and nothing here runs in CI.

### Prerequisites (one-time)

#### Start Chrome with CDP

Either the daily Chrome (zero setup, lower isolation):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 &
```

or a dedicated verification profile (recommended for repeated use):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/.cache/firefly-chrome-profile" &
```

First time on the dedicated profile: open Firefly, log into the social accounts to be tested, install MetaMask, import a throwaway test wallet (no real funds) and connect it. The profile persists afterwards.

With the daily Chrome the agent is operating in the browser the user is working in. It always opens its own tab and never closes the browser, but it is still the user's real session.

#### Point the browser tool at it

Confirm CDP is reachable:

```bash
curl -s http://localhost:9222/json/version | head -1
```

`connection refused` means Chrome isn't running with `--remote-debugging-port=9222`. Tell the user the launch command; don't try to start Chrome yourself.

Your harness's browser tool (Playwright MCP, Chrome MCP, agent-browser) must be configured to attach to that endpoint rather than launch its own browser. For the Playwright MCP that is `PLAYWRIGHT_MCP_CDP_ENDPOINT=http://localhost:9222`, set in the user's personal agent config (`.claude/settings.local.json` for Claude Code, `.codex/config.toml` for Codex). The repo's `e2e/fixtures.ts` reads `PLAYWRIGHT_CDP_ENDPOINT` with the same default, opens its own tab and never calls `browser.close()`.

### Dev server

| Surface       | Command                                          | URL                     |
| ------------- | ------------------------------------------------ | ----------------------- |
| `apps/web`    | `pnpm --filter=@dimensiondev/firefly-web dev`    | `http://localhost:3000` |
| `apps/wallet` | `pnpm --filter=@dimensiondev/firefly-wallet dev` | `http://localhost:3001` |

Start it in the background and keep a handle so you can stop it later. Poll until it answers (`curl -s -o /dev/null -w "%{http_code}" http://localhost:3000` returns 200 / 304 / 307); a cold build can take 30–60 s. If it crashes on boot, report the error and stop; don't verify against a broken server.

### Pre-flight before the walk

1. CDP reachable (the `curl` above).
2. Logged in: open a new tab, navigate to the app's entry route and check where you land. A login route (`/login`, `/welcome`, `/sign-in`) or a "Sign in" call to action means the user must log in themselves in that Chrome; tell them and wait. Don't drive OAuth for them.
3. If the plan's "Wallet interactions required" section lists anything, announce it: how many popups to expect, which actions, and that MetaMask should be unlocked. If any step is an `eth_sendTransaction` and the connected wallet is on mainnet with real funds, refuse to continue until the user switches to a testnet or a throwaway wallet.

### Driving the browser

- Always open a new tab first; never navigate a tab the user already has open.
- Pin a deterministic viewport (1440×900 desktop, 390×844 for mobile-shaped flows).
- Prefer an accessibility snapshot for finding elements; take screenshots for evidence.
- Screenshots go to `.ff-task/<key>/verification/` as `<NN>-<slug>.png` (`01-initial-load.png`, `03-error-state.png`), so they are easy to reference in the report and the PR.
- Never call the tool that closes the browser. Under CDP that closes the user's entire Chrome, with every tab they had open. Close only the tabs you opened.
- Don't install browsers through the tool; you are attached to the user's Chrome.

### The walk

Bug fix: walk the reproduction steps from the plan. Screenshot the initial state, each meaningful step, and the moment the bug used to appear. The bug must not reproduce; if it does, the fix didn't work, so go back to implementation rather than papering over it. Finish with a final-state screenshot.

Feature: for each acceptance criterion, screenshot the default state, perform the criterion's actions, screenshot the outcome, and also capture any negative path the criterion describes.

Before any step listed under "Wallet interactions required", pause and post:

> Wallet popup expected for **<action>**. Please confirm or sign in MetaMask, then reply "continue".

Wait for the reply. You cannot see inside the extension popup, so never assume it resolved on its own and never try to click through it. After the user continues, wait for a post-popup signal in the page (a toast, a route change) before moving on.

At the end, read the browser console. New errors during the walk are findings; pre-existing warnings unrelated to the change are noted, not fixed.

## Figma comparison (features with a design reference)

Fetch the node screenshot with the Figma MCP `get_screenshot` tool (`fileKey` and `nodeId` from the URL, `-` converted to `:`) and save it as `.ff-task/<key>/verification/figma-<slug>.png`. Compare it against the matching implementation screenshot (from either tier) and list concrete deltas, for example:

- Color: `#A3A3A3` (impl) vs `#9CA3AF` (Figma) on the handle; likely `text-gray-400` vs `text-gray-500`
- Spacing: `gap-3` (12px) vs 16px in Figma
- Font weight: 400 vs 500 on the bio paragraph
- Icon: outlined vs solid on the verification badge
- Copy: "Sign in" vs "Log in"

If nothing stands out, say "No notable visual diffs vs Figma" only after actually comparing the two images.

## Cleanup

- Tier 2: close the tabs you opened; leave everything else.
- Stop any dev server you started yourself. The hermetic config stops the one it booted.
- Keep the screenshots; they go into the PR.

## Report

```markdown
## Verification Report — FW-NNNN

### Static checks
- typecheck / lint / test: pass or fail per command (with pre-existing failures named as caveats)

### Hermetic e2e (pnpm test:e2e:ci)
- new spec(s): e2e/hermetic/<file>.spec.ts — pass / fail, and what each asserts
- full hermetic suite: pass / fail

### CDP walk (only for steps that needed the real wallet or OAuth; <app> :<port>)
- which steps, and why they could not be stubbed
- Bug: no longer reproduces / still reproduces (details)
- Feature: criterion-by-criterion pass/fail with the screenshot filename for each
- Screenshots: .ff-task/<key>/verification/*.png (N images)

### Figma delta (when applicable)
- concrete diffs, or "no notable diffs"

### Console errors
- new errors, or "none"

### Outstanding issues
- edge cases found, regressions noticed, anything outside the plan
```

Show the screenshots inline where the harness allows it. If anything above failed, don't proceed to close-out; fix it and re-run the verification instead of declaring "done with caveats".

## Pitfalls

- Walking a flow in the user's Chrome that the hermetic fixtures could have stubbed. The CDP run is not reproducible and leaves no regression test behind.
- A hermetic spec that depends on an unstubbed endpoint. It passes on a machine with a warm backend and fails in CI.
- Closing the browser through the tool while attached over CDP: it kills the user's whole Chrome session.
- Navigating an existing tab: the user may be reading something there. Open new, navigate new.
- Clicking through a wallet popup, or assuming it auto-resolved. Always pause and let the user act.
- Sending mainnet transactions with real funds. Testnet or a labelled throwaway wallet only.
- Claiming "verified" without the commands, output and screenshots to show for it.
- Skipping the browser walk for UI changes; typecheck, lint and unit tests prove the code compiles, not that the feature works.
- Reporting "no visual diffs" without pulling the Figma screenshot.
- Screenshots without descriptive filenames.
- Leaving the dev server running afterwards.
