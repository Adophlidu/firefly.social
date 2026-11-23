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

/**
 * The order side that follows a perps activity: the direction the trader ended up in for an
 * Open, Increased or Flip (reversal). A Close or Reduced leaves nothing to follow, so the order
 * form opens on its default side.
 */
export function resolvePerpsActivityOrderDirection(activity: {
    action: string;
    dir: string;
    side: string;
    pos_before: string;
    net_sz: string;
}): 'buy' | 'sell' {
    if (activity.action === 'Close' || activity.action === 'Reduced') return 'buy';
    const isLong =
        activity.action === 'Flip'
            ? Number(activity.pos_before) + Number(activity.net_sz) > 0
            : isPerpsActivityLong(activity);
    return isLong ? 'buy' : 'sell';
}
