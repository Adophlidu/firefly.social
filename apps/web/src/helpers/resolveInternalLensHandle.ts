/**
 * Derive the handle of the internally-registered (managed) Lens account for a
 * Firefly user — the auto-created `ff-<uid>` account used as the default
 * Orb/FIFA comment author (FW-7852). Lower-cased to match Lens handle casing.
 *
 * Returns `undefined` when there is no uid (not logged in), so callers can use
 * it directly in equality checks without a separate null guard.
 */
export function resolveInternalLensHandle(uid?: string | null): string | undefined {
    return uid ? `ff-${uid}`.toLowerCase() : undefined;
}

// Backend auto-assigns the managed Lens account `ff-<uid>` (or `ff1-<uid>` …
// `ff9-<uid>` on collision), with `<uid>` = `Account.showId(_id)` baked in at
// creation. That uid can diverge from the account's current display uid after a
// uid-algorithm change (FW-8165), so match the reserved shape, not the exact
// uid. `\d{9,}` keeps real 10-digit uids in and vanity handles (`ff-42`) out.
const INTERNAL_LENS_HANDLE_RE = /^ff[1-9]?-\d{9,}$/;

/**
 * True when `handle` refers to the internal managed Lens account, tolerating the
 * `lens/` full-handle prefix and the `.lens` namespace suffix. Matches the
 * exact `ff-<uid>` derived from `uid`, or — regardless of `uid` — any handle in
 * the backend's reserved `ff[1-9]?-<uid>` shape.
 */
export function matchesInternalLensHandle(handle: string | null | undefined, uid?: string | null): boolean {
    if (!handle) return false;
    const normalized = handle
        .toLowerCase()
        .replace(/^lens\//, '')
        .replace(/\.lens$/, '');
    if (INTERNAL_LENS_HANDLE_RE.test(normalized)) return true;
    const internalHandle = resolveInternalLensHandle(uid);
    return !!internalHandle && normalized === internalHandle;
}
