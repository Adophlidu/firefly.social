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

/**
 * True when `handle` refers to the internal `ff-<uid>` Lens account, tolerating
 * the `lens/` full-handle prefix and the `.lens` namespace suffix — i.e. all of
 * `ff-<uid>`, `ff-<uid>.lens`, and `lens/ff-<uid>` match.
 */
export function matchesInternalLensHandle(handle: string | null | undefined, uid?: string | null): boolean {
    const internalHandle = resolveInternalLensHandle(uid);
    if (!internalHandle || !handle) return false;
    const normalized = handle
        .toLowerCase()
        .replace(/^lens\//, '')
        .replace(/\.lens$/, '');
    return normalized === internalHandle;
}
