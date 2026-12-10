/**
 * Tracks failed resource URLs so we stop re-requesting them. Two layers:
 * - exact URL: a failed URL is never requested again.
 * - per-host breaker: after enough failures (e.g. a 429 storm) a whole host is
 *   skipped for a cooldown, then probed again.
 */

// Failures from one host before its breaker trips.
const HOST_FAILURE_THRESHOLD = 5;
// How long a tripped host is skipped before we probe it again.
const HOST_COOLDOWN = 30_000;

const failedUrls = new Set<string>();
const hostState = new Map<string, { failures: number; cooldownUntil: number }>();

function getHost(url: string): string | undefined {
    try {
        return new URL(url).host;
    } catch {
        return undefined;
    }
}

export interface ResourceFailureOptions {
    /**
     * Set to false for hosts where a missing file is routine (e.g. coin icons that
     * were never uploaded): the failed URL is still remembered, but it neither
     * counts toward the host breaker nor is skipped because the breaker tripped.
     */
    hostBreaker?: boolean;
}

export function reportResourceFailure(
    url: string | undefined,
    { hostBreaker = true }: ResourceFailureOptions = {},
): void {
    if (!url) return;
    failedUrls.add(url);
    if (!hostBreaker) return;

    const host = getHost(url);
    if (!host) return;

    const state = hostState.get(host) ?? { failures: 0, cooldownUntil: 0 };
    state.failures += 1;
    if (state.failures >= HOST_FAILURE_THRESHOLD) {
        state.cooldownUntil = Date.now() + HOST_COOLDOWN;
    }
    hostState.set(host, state);
}

export function shouldSkipResource(
    url: string | undefined,
    { hostBreaker = true }: ResourceFailureOptions = {},
): boolean {
    if (!url) return false;
    if (failedUrls.has(url)) return true;
    if (!hostBreaker) return false;

    const host = getHost(url);
    if (!host) return false;

    const state = hostState.get(host);
    if (!state) return false;

    if (Date.now() < state.cooldownUntil) return true;

    // Cooldown elapsed: reset so the host gets probed again.
    if (state.cooldownUntil) {
        state.failures = 0;
        state.cooldownUntil = 0;
    }
    return false;
}
