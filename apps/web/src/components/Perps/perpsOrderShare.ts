import type { PerpsMutationSettled } from '@dimensiondev/iframe-bridge';

import { toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';

export interface PerpsOrderShare {
    /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA`. */
    coin: string;
    side: 'long' | 'short';
}

/**
 * The trade worth offering to share after an order settles: one that filled and opened or added
 * to a position. A resting limit order has not traded yet, and a reducing order has nothing to
 * announce. Null for everything else.
 */
export function resolvePerpsOrderShare(settled: PerpsMutationSettled): PerpsOrderShare | null {
    if (settled.operation !== 'place-order' || settled.status !== 'success') return null;
    if (settled.orderOutcome !== 'filled' || !settled.opensPosition) return null;

    const order = settled.orderNotifications?.find((result) => result.side);
    const coin = order?.coin ?? settled.coin;
    if (!order?.side || !coin) return null;

    return { coin: toRawPerpsMarketName(coin), side: order.side === 'B' ? 'long' : 'short' };
}

export interface PerpsCloseShare {
    /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA`. */
    coin: string;
    /** The orders that filled; their fills say how much closed and at what result. */
    orderIds: number[];
}

/**
 * The settled mutation that may have closed or cut a position: a filled order the wallet says did
 * not open one (`opensPosition: false`), or a filled market/limit close. The result itself comes
 * from the fills (`summarizePerpsCloseFills`). An older wallet that does not send `opensPosition`
 * is not treated as a close. Null for everything else, a resting limit close included.
 */
export function resolvePerpsCloseShare(settled: PerpsMutationSettled): PerpsCloseShare | null {
    if (settled.status !== 'success') return null;
    if (settled.operation === 'place-order') {
        if (settled.orderOutcome !== 'filled' || settled.opensPosition !== false) return null;
    } else if (settled.operation !== 'market-close' && settled.operation !== 'limit-close') {
        return null;
    }

    const filled = settled.orderNotifications?.filter((result) => result.status === 'filled') ?? [];
    const coin = filled.find((result) => result.coin)?.coin ?? settled.coin;
    if (!filled.length || !coin) return null;

    return { coin: toRawPerpsMarketName(coin), orderIds: filled.map((result) => result.orderId) };
}

/** The most keys a prompt dedupe set keeps; the oldest are forgotten first. */
const MAX_REMEMBERED_PROMPTS = 200;

/** Adds `key` and drops the oldest entries past `limit`, so a long session does not grow the set forever. */
export function rememberPerpsPromptKey(keys: Set<string>, key: string, limit = MAX_REMEMBERED_PROMPTS) {
    keys.delete(key);
    keys.add(key);

    for (const oldest of keys) {
        if (keys.size <= limit) break;
        keys.delete(oldest);
    }
}

function toPerpsPositionPromptKey(address: string, coin: string, side: 'long' | 'short') {
    return `${address.toLowerCase()}:${coin}:${side}`;
}

/**
 * Whether a close should prompt: a partial cut prompts once per position (address, coin, side),
 * a full close always prompts and resets the position, so the next position on the same market
 * prompts again. Derived prices are not part of the key: they are rounded from the fills and can
 * differ between two cuts of the same position.
 */
export function shouldPromptPerpsClose(
    promptedPartials: Set<string>,
    address: string,
    result: { coin: string; side: 'long' | 'short'; fullyClosed: boolean },
) {
    const key = toPerpsPositionPromptKey(address, result.coin, result.side);
    if (result.fullyClosed) {
        promptedPartials.delete(key);
        return true;
    }
    if (promptedPartials.has(key)) return false;
    rememberPerpsPromptKey(promptedPartials, key);
    return true;
}

/** A new open or add on a position: its next cut may prompt again. */
export function resetPerpsClosePrompt(promptedPartials: Set<string>, address: string, share: PerpsOrderShare) {
    promptedPartials.delete(toPerpsPositionPromptKey(address, share.coin, share.side));
}
