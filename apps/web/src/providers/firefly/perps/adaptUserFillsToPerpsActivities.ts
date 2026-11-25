import BigNumber from 'bignumber.js';

import { isPerpsFill } from '#/helpers/perps/computePerpsTradingTraits.js';
import type { PerpsActivity } from '#/providers/types/Firefly.js';

/** A Hyperliquid fill as returned by `info.userFills` / `info.userFillsByTime` (raw or time-aggregated). */
export interface HyperliquidUserFill {
    coin: string;
    px: string;
    sz: string;
    side: 'B' | 'A';
    time: number;
    startPosition: string;
    dir: string;
    closedPnl: string;
    hash: string;
    oid: number;
    crossed: boolean;
    fee: string;
}

/** The directions the backend timeline keeps; anything else (e.g. Auto-Deleveraging) is noise. */
const TIMELINE_DIRS = new Set(['Open Long', 'Open Short', 'Close Long', 'Close Short', 'Long > Short', 'Short > Long']);

/** The backend treats |position| below this as flat when deriving the action. */
const FLAT_EPSILON = 1e-12;

interface FillGroup {
    hash: string;
    coin: string;
    dir: string;
    fills: HyperliquidUserFill[];
}

function isFlat(value: BigNumber.Value) {
    return new BigNumber(value).abs().lt(FLAT_EPSILON);
}

/**
 * Mirrors the backend's `pos_before + net_sz` derivation: Open on flat, Close on flat
 * afterwards, Flip on a sign change, otherwise Increased or Reduced.
 */
function derivePerpsAction(posBefore: BigNumber, netSz: BigNumber): PerpsActivity['action'] {
    const posAfter = posBefore.plus(netSz);
    if (isFlat(posBefore)) return 'Open';
    if (isFlat(posAfter)) return 'Close';
    if (posBefore.times(posAfter).lt(0)) return 'Flip';
    return posAfter.abs().gt(posBefore.abs()) ? 'Increased' : 'Reduced';
}

/**
 * The executed order direction, matching the backend's `side`: an Open Long and a
 * Close Short are both buys ("long"), an Open Short and a Close Long both sells.
 */
function derivePerpsSide(dir: string): PerpsActivity['side'] {
    return dir === 'Open Long' || dir === 'Close Short' || dir === 'Short > Long' ? 'long' : 'short';
}

function adaptFillGroup({ hash, coin, dir, fills }: FillGroup, owner: string): PerpsActivity {
    const oldest = fills[0];
    const buySz = fills.filter(({ side }) => side === 'B').reduce((sum, { sz }) => sum.plus(sz), new BigNumber(0));
    const sellSz = fills.filter(({ side }) => side === 'A').reduce((sum, { sz }) => sum.plus(sz), new BigNumber(0));
    const netSz = buySz.minus(sellSz);
    const totalSz = buySz.plus(sellSz);
    const notional = fills.reduce((sum, { px, sz }) => sum.plus(new BigNumber(px).times(sz)), new BigNumber(0));
    const eventAt = Math.floor(Math.max(...fills.map(({ time }) => time)) / 1000);
    const latest = fills[fills.length - 1];

    return {
        tx_key: hash,
        hash,
        owner,
        wallet: owner,
        coin,
        side: derivePerpsSide(dir),
        dir,
        action: derivePerpsAction(new BigNumber(oldest.startPosition), netSz),
        pos_before: oldest.startPosition,
        net_sz: netSz.toFixed(),
        crossed: latest.crossed ? 1 : 0,
        total_sz: totalSz.toFixed(),
        avg_px: totalSz.isZero() ? '0' : notional.div(totalSz).toFixed(),
        notional: notional.toFixed(),
        // Hyperliquid no longer returns the account's leverage with fills; an empty
        // string is the contract's "unavailable" value and hides the badge.
        leverage_setting: '',
        fee: fills.reduce((sum, { fee }) => sum.plus(fee), new BigNumber(0)).toFixed(),
        closed_pnl: fills.reduce((sum, { closedPnl }) => sum.plus(closedPnl), new BigNumber(0)).toFixed(),
        fill_count: fills.length,
        order_count: new Set(fills.map(({ oid }) => oid)).size,
        event_at: eventAt,
        timestamp: String(eventAt),
        like_count: 0,
        is_like: false,
    };
}

/**
 * Turns Hyperliquid fills of one address into timeline activities. Fills are grouped the
 * way the backend aggregates its ingested table (per hash + coin + dir) so `tx_key`
 * stays a real Hyperliquid tx hash, and the result is newest first. Input order does
 * not matter: `userFills` returns newest first while `userFillsByTime` may not.
 */
export function adaptUserFillsToPerpsActivities(fills: HyperliquidUserFill[], owner: string): PerpsActivity[] {
    const groups = new Map<string, FillGroup>();
    for (const fill of fills) {
        if (!TIMELINE_DIRS.has(fill.dir) || !isPerpsFill(fill)) continue;
        const key = `${fill.hash}:${fill.coin}:${fill.dir}`;
        const group = groups.get(key);
        if (group) group.fills.push(fill);
        else groups.set(key, { hash: fill.hash, coin: fill.coin, dir: fill.dir, fills: [fill] });
    }

    const ownerAddress = owner.toLowerCase();
    return [...groups.values()]
        .map((group) => {
            // The group's position math runs oldest first, whatever order fills arrived in.
            const ordered: FillGroup = { ...group, fills: group.fills.slice().sort((a, b) => a.time - b.time) };
            return adaptFillGroup(ordered, ownerAddress);
        })
        .sort((first, second) => second.event_at - first.event_at || second.tx_key.localeCompare(first.tx_key));
}
