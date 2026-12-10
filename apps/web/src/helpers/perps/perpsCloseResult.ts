import BigNumber from 'bignumber.js';

/** The fields of a Hyperliquid user fill that the close result reads. */
export interface PerpsCloseFill {
    coin: string;
    px: string;
    sz: string;
    side: 'B' | 'A';
    time: number;
    /** Signed position size before this fill. */
    startPosition: string;
    /** "Open Long", "Close Long", "Long > Short", ... */
    dir: string;
    /** Realised PnL of the closing part of the fill, fees not deducted. */
    closedPnl: string;
    oid: number;
}

export interface PerpsCloseSummary {
    /** The side of the position that was closed. */
    side: 'long' | 'short';
    /** Size closed by these fills, in coin units. */
    closedSize: string;
    /** The position's average entry price, derived from the realised PnL. */
    entryPrice: string;
    /** Size-weighted average fill price of the closing part. */
    exitPrice: string;
    /** No position (or the opposite one, after a flip) is left on the side that was closed. */
    fullyClosed: boolean;
}

function closedSideOf(dir: string): 'long' | 'short' | null {
    if (dir === 'Close Long' || dir.startsWith('Long >')) return 'long';
    if (dir === 'Close Short' || dir.startsWith('Short >')) return 'short';
    return null;
}

/**
 * Sums the fills of the given orders that closed part of a `coin` position. The entry price comes
 * from the realised PnL (`closedPnl = (exit - entry) × size` for a long), which Hyperliquid
 * measures against the position's average entry, so no snapshot of the position before the fill
 * is needed. A flip (`Long > Short`) counts only its closing part, the old position's size.
 * Null when no fill closed anything.
 */
export function summarizePerpsCloseFills(
    fills: readonly PerpsCloseFill[],
    { coin, orderIds }: { coin: string; orderIds: readonly number[] },
): PerpsCloseSummary | null {
    const ids = new Set(orderIds);
    const closing = fills
        .filter((fill) => fill.coin === coin && ids.has(fill.oid) && closedSideOf(fill.dir))
        .toSorted((first, second) => first.time - second.time);
    const side = closing.length ? closedSideOf(closing[0].dir) : null;
    if (!side) return null;

    let size = new BigNumber(0);
    let notional = new BigNumber(0);
    let pnl = new BigNumber(0);
    let last: PerpsCloseFill | null = null;
    for (const fill of closing) {
        if (closedSideOf(fill.dir) !== side) continue;
        const fillSize = fill.dir.startsWith('Close')
            ? new BigNumber(fill.sz)
            : BigNumber.min(new BigNumber(fill.startPosition).abs(), fill.sz);
        if (!fillSize.isFinite() || fillSize.lte(0)) continue;
        size = size.plus(fillSize);
        notional = notional.plus(fillSize.times(fill.px));
        pnl = pnl.plus(fill.closedPnl);
        last = fill;
    }

    if (!last || size.lte(0) || !notional.isFinite() || !pnl.isFinite()) return null;

    const exit = notional.div(size);
    const pnlPerUnit = pnl.div(size);
    const entry = side === 'long' ? exit.minus(pnlPerUnit) : exit.plus(pnlPerUnit);
    if (!entry.isFinite() || entry.lte(0)) return null;

    const remaining = new BigNumber(last.startPosition).plus(last.side === 'B' ? last.sz : `-${last.sz}`);
    const fullyClosed = side === 'long' ? remaining.lte(0) : remaining.gte(0);

    return {
        side,
        closedSize: size.toFixed(),
        entryPrice: entry.toFixed(),
        exitPrice: exit.toFixed(),
        fullyClosed,
    };
}

/**
 * Return on equity of a closed trade in percent: the price move times the leverage, signed for
 * the side. Matches what the position showed as ROE right before the close, fees aside.
 */
export function computePerpsCloseRoe({
    side,
    entryPrice,
    exitPrice,
    leverage,
}: {
    side: 'long' | 'short';
    entryPrice: BigNumber.Value;
    exitPrice: BigNumber.Value;
    leverage: number;
}): number {
    const entry = new BigNumber(entryPrice);
    const move = new BigNumber(exitPrice).minus(entry).div(entry);
    const roe = move
        .times(leverage)
        .times(side === 'long' ? 100 : -100)
        .toNumber();
    return Number.isFinite(roe) ? roe : 0;
}
