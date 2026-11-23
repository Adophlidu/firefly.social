const HYPERLIQUID_INFO_URL = 'https://api.hyperliquid.xyz/info';
const REQUEST_TIMEOUT_MS = 5_000;

// Direct HTTP to the public info API instead of perps-core's client: the route handlers read
// public endpoints only, and explicit timeouts keep a slow upstream from holding the
// request open indefinitely.
export async function postHyperliquidInfo<T>(body: Record<string, unknown>): Promise<T> {
    const response = await fetch(HYPERLIQUID_INFO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Hyperliquid ${String(body.type)} failed with ${response.status}`);
    return (await response.json()) as T;
}
