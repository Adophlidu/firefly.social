const FORCE_SIGN_OUT_TIMEOUT_MS = 5_000;

/**
 * Bounded, no-upstream teardown of every NextAuth / X auth cookie via
 * `/api/auth/force-signout`.
 *
 * Replaces `signOut()` on paths that must not hang: NextAuth's `signOut()` is
 * non-abortable and fetches `/api/auth/signout`, so a slow response leaves the
 * session cookie — and the OAuth tokens embedded in its JWT — behind. That stale
 * cookie is what wedges the next page load into the auth-transition deadline.
 */
export async function forceTwitterSignOut(): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
        await fetch('/api/auth/force-signout', {
            method: 'POST',
            signal: AbortSignal.timeout(FORCE_SIGN_OUT_TIMEOUT_MS),
        });
    } catch {
        // Best-effort. The wipe is idempotent and retried the next time a
        // resume/login fails, and the route has no upstream call to stall on.
    }
}
