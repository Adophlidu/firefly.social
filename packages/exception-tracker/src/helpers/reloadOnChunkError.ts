import { isChunkLoadError, isFlightStreamError } from '#/helpers/classifyError.js';
import { isPageTearingDown } from '#/helpers/pageLifecycle.js';

/**
 * Per-tab, survives-reload guard key. sessionStorage is scoped to the tab and
 * persists across a `location.reload()`, so it lets us reload at most once per
 * failure cycle without looping.
 */
const CHUNK_RELOAD_GUARD_KEY = 'firefly:chunk-reload-attempted';

/**
 * True for transient navigation-stream failures recoverable by a reload:
 * chunk-load errors and truncated RSC (Flight) stream errors (React #412,
 * vercel/next.js#97337 — a direct page load of the same URL renders fine).
 * They share one guard budget so a failure cycle producing both kinds still
 * gets exactly one reload.
 */
function isReloadableNavigationError(error: Error | string): boolean {
    return isChunkLoadError(error) || isFlightStreamError(error);
}

/**
 * True when a reload was already attempted for the current failure cycle.
 * All storage access is guarded because sessionStorage can throw in private
 * mode or when storage is disabled.
 */
function hasReloadGuard(): boolean {
    try {
        return sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) === '1';
    } catch {
        return false;
    }
}

/**
 * Persists the guard and confirms it stuck by reading it back. Returns false
 * when storage is unavailable — a reload we cannot record would loop forever,
 * so callers must NOT reload unless this returns true.
 */
function setReloadGuard(): boolean {
    try {
        sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, '1');
        return sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) === '1';
    } catch {
        return false;
    }
}

/**
 * Removes the guard. MUST be called on a confirmed successful client render so
 * a later genuine chunk failure can also recover once; otherwise the first-ever
 * reload permanently disables the mechanism for the tab.
 */
export function clearChunkReloadGuard(): void {
    try {
        sessionStorage.removeItem(CHUNK_RELOAD_GUARD_KEY);
    } catch {
        // ignore (private mode / disabled storage)
    }
}

/**
 * True when a chunk-error reload was already attempted this cycle (guard set).
 * Exposed so reports can be tagged with `reloadAttempted` for triage:
 * `reloadAttempted:1` + still failing = the reload didn't recover it (likely
 * post-deploy skew — stale client); `reloadAttempted:0` = first failure.
 */
export function hasReloadedForChunkError(): boolean {
    return hasReloadGuard();
}

/**
 * True when a reloadable navigation error (chunk load / truncated Flight
 * stream) has already burned its one-shot reload this cycle, so a fresh call
 * to `reloadOnceForChunkError` would be a no-op. Pure (no storage writes, no
 * navigation) — safe to call from `render()`.
 *
 * Callers use this to stop showing a "reload is coming" placeholder (null /
 * a minimal splash) once the reload has already been tried and failed to fix
 * it, and fall through to a real recoverable UI (crash card with retry)
 * instead of leaving the user stuck forever.
 */
export function isChunkErrorReloadExhausted(error: Error | string): boolean {
    if (typeof window === 'undefined') return false;
    if (!isReloadableNavigationError(error)) return false;
    // During teardown the failure is an aborted fetch, not a real outage —
    // treat it the same as "not exhausted yet" so callers keep waiting
    // rather than flashing a crash card mid-navigation.
    if (isPageTearingDown()) return false;
    return hasReloadGuard();
}

/**
 * Recovers from a transient navigation-stream failure — a ChunkLoadError or a
 * truncated RSC (Flight) stream (React #412) — by reloading the page exactly
 * once per failure cycle. The exported name keeps "chunk" for continuity; it
 * covers both kinds.
 *
 * - Returns false (does nothing) off the server or for non-reloadable errors.
 * - Returns false when the page is tearing down (navigation/close/background) —
 *   the failure there is an aborted fetch, not an outage; reloading would fight
 *   the navigation and can loop. Idle crashes (page still up) still reload once.
 * - Returns false if a reload was already attempted (guard set) — the caller
 *   should render a minimal, indexable fallback instead of reloading again.
 * - Otherwise persists the guard and reloads, returning true. If persisting the
 *   guard fails (storage disabled) it does NOT reload, to stay loop-safe.
 */
export function reloadOnceForChunkError(error: Error | string): boolean {
    if (typeof window === 'undefined') return false;
    if (!isReloadableNavigationError(error)) return false;

    // Skip during teardown: the chunk fetch was aborted by navigation/close,
    // not a real outage. Single chokepoint covering global handlers + every
    // error boundary with zero call-site edits.
    if (isPageTearingDown()) return false;

    // A reload was already attempted this cycle: don't loop. Let the caller
    // fall through to a fallback render.
    if (hasReloadGuard()) return false;

    // Persist the guard BEFORE reloading; bail if it can't be recorded.
    if (!setReloadGuard()) return false;

    window.location.reload();
    return true;
}
