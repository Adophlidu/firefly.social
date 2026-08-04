/**
 * Page-lifecycle tracking for teardown-safe chunk-load recovery.
 *
 * A chunk fetch that fails *during* page teardown (navigation away, tab close,
 * backgrounding) is almost always an aborted request — benign noise, not a real
 * outage worth reloading for. We latch a `tearingDown` flag so the chunk-reload
 * path can short-circuit, and reset it when the page becomes interactive again
 * (bfcache restore / return from background) so a genuine later idle crash
 * still recovers once.
 *
 * The decision logic is factored into the pure {@link decideTearingDown} so it
 * can be unit-tested in a node env with no DOM; the listeners here just feed it
 * lifecycle signals and store the result.
 */

/**
 * Which lifecycle signal fired.
 * - `teardown`  → page is going away (`pagehide`). Latches on.
 * - `visibility`→ `visibilitychange`; the resulting state is read from
 *                 `document.visibilityState` (`hidden` latches on, `visible` resets).
 * - `restore`   → `pageshow` (bfcache restore / fresh show). Resets off.
 */
export type PageLifecycleSignal = 'teardown' | 'visibility' | 'restore';

/**
 * Pure decision: returns the new `tearingDown` state for a lifecycle signal.
 * Stateless — safe to call from a node test env with no DOM.
 *
 * `visibilityState` is only consulted for the `visibility` signal.
 */
export function decideTearingDown(signal: PageLifecycleSignal, visibilityState?: DocumentVisibilityState): boolean {
    switch (signal) {
        case 'teardown':
            // Page is unloading/navigating away — latch on.
            return true;
        case 'restore':
            // Page is interactive again (bfcache restore or fresh load) — reset.
            return false;
        case 'visibility':
            // hidden (backgrounded) latches on; visible resets off.
            return visibilityState === 'hidden';
        default:
            return false;
    }
}

let tearingDown = false;

/** True when the page is tearing down (unloading/backgrounded). Read by the reload path. */
export function isPageTearingDown(): boolean {
    return tearingDown;
}

/** Test-only: reset the module latch. */
export function resetPageTearingDown(): void {
    tearingDown = false;
}

let listenersInstalled = false;

function latch(signal: PageLifecycleSignal): void {
    tearingDown = decideTearingDown(signal, document.visibilityState);
}

/**
 * Installs the lifecycle listeners that drive the `tearingDown` latch.
 * Idempotent. Client-only — caller (`initGlobalErrorHandlers`) guards `window`.
 *
 * Uses `pagehide` + `visibilitychange` (both bfcache-compatible) plus `pageshow`
 * to reset on restore. `beforeunload` is intentionally omitted: a passive
 * listener is unnecessary here (`pagehide` already covers unload) and adding it
 * can disable bfcache on some browsers, which would defeat the reset logic.
 */
export function installPageLifecycleListeners(): void {
    if (listenersInstalled) return;
    listenersInstalled = true;

    const opts: AddEventListenerOptions = { capture: true };

    // Page is going away (navigation, close, reload). Latches on.
    window.addEventListener('pagehide', () => latch('teardown'), opts);

    // Tab backgrounded (hidden) → latch on; returned to foreground (visible) → reset.
    window.addEventListener('visibilitychange', () => latch('visibility'), opts);

    // Page shown again — bfcache restore (persisted) or a fresh show. Resets off.
    window.addEventListener('pageshow', () => latch('restore'), opts);
}
