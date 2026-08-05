/**
 * Resolve whether a perps activity affected a LONG position.
 *
 * `dir` is the authoritative Hyperliquid direction (e.g. "Open Long",
 * "Close Short") and carries the position direction. `side` is only the
 * order side (buy/sell) and flips for Close/Reduce actions — a "Close Long"
 * is a sell, so side is "short" — so it must not be used to derive position
 * direction, otherwise a Close Long renders as Short.
 */
export function isPerpsActivityLong(activity: { dir: string; side: string }): boolean {
    const dir = activity.dir;
    if (dir.endsWith('Long')) return true;
    if (dir.endsWith('Short')) return false;
    return activity.side === 'long';
}
