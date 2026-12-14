import type BigNumber from 'bignumber.js';

import { usdtBaseUnitsToUsd } from '#/formatUsdtBaseUnits.js';
import { type RenaissActivity, RenaissActivityType } from '#/types.js';

export type CardsHistoryKind = 'pull' | 'gacha' | 'buyback' | 'deposit' | 'withdraw';

const HISTORY_KINDS: Record<string, CardsHistoryKind> = {
    // The pack spend of a rip.
    [RenaissActivityType.GachaV3Pull]: 'gacha',
    [RenaissActivityType.GachaV3Buyback]: 'buyback',
    [RenaissActivityType.Buyback]: 'buyback',
    [RenaissActivityType.PerpBuyback]: 'buyback',
    // The settlement of a pulled card once its buyback window has passed.
    [RenaissActivityType.GachaV3ReleaseToken]: 'pull',
    [RenaissActivityType.Pull]: 'pull',
    [RenaissActivityType.PerpPull]: 'pull',
    [RenaissActivityType.Mint]: 'pull',
    // Cash moved in or out of the hosted EOA (the feed's `includeFunding` rows).
    [RenaissActivityType.Deposit]: 'deposit',
    [RenaissActivityType.Withdraw]: 'withdraw',
};

/** The Cards History row kind of an activity; `null` for types the History tab does not show. */
export function getCardsHistoryKind(activity: Pick<RenaissActivity, 'type'>): CardsHistoryKind | null {
    return HISTORY_KINDS[activity.type] ?? null;
}

/**
 * The key of a History row, unique across a feed: the v2 feed sends `ordinal: null` and one
 * release transaction settles several cards, so the card ids tell the rows of one hash apart. A
 * funding row is keyed by its log, as a buyback payout may share the hash of its buyback row.
 */
export function getCardsHistoryRowKey(
    activity: Pick<
        RenaissActivity,
        | 'type'
        | 'txHash'
        | 'ordinal'
        | 'nftTokenId'
        | 'releaseTokenId'
        | 'buybackIds'
        | 'collectibles'
        | 'depositWithdraw'
    >,
): string {
    if (activity.depositWithdraw) return `${activity.txHash}-${activity.type}-${activity.depositWithdraw.log_index}`;
    const ordinal =
        activity.ordinal ??
        activity.nftTokenId ??
        activity.releaseTokenId ??
        activity.buybackIds?.join(',') ??
        activity.collectibles?.map((collectible) => collectible.tokenId ?? '').join(',') ??
        '';
    return `${activity.txHash}-${ordinal}`;
}

export interface CardsHistoryCard {
    name: string | null;
    imageUrl: string | null;
    /** The card's set (series), when the row has it. */
    setName: string | null;
}

/**
 * The card a History row shows: the backend's `card` first, then the first `collectibles` entry, which
 * is where the v2 gacha pull and buyback rows carry it, then `item` (the settlement rows). `item` comes
 * last because the v2 buyback rows name the pack there, not the card.
 */
export function getCardsHistoryCard(
    activity: Pick<RenaissActivity, 'card' | 'item' | 'collectibles'>,
): CardsHistoryCard {
    const collectible = activity.collectibles?.[0];
    return {
        name: activity.card?.name || collectible?.name || activity.item?.name || activity.item?.title || null,
        imageUrl:
            activity.card?.frontImageUrl ||
            collectible?.frontImageUrl ||
            activity.item?.frontImageUrl ||
            activity.item?.imageUrl ||
            null,
        setName: activity.card?.setName || collectible?.subtitle || null,
    };
}

/**
 * The signed USD amount of a History row: a Gacha row spends cash (`-1`), a Buy Back row credits it
 * (`1`), both read from `priceInUsdt ?? totalAmount`; a Deposit adds `amount` and a Withdraw takes
 * it out (all 18-decimal base units). `null` for Pull rows, hidden types and rows without a usable
 * amount.
 */
export function getCardsHistoryAmount(
    activity: Pick<RenaissActivity, 'type' | 'priceInUsdt' | 'totalAmount' | 'amount'>,
): { sign: 1 | -1; usd: BigNumber } | null {
    const kind = getCardsHistoryKind(activity);
    if (kind === 'deposit' || kind === 'withdraw') {
        const usd = usdtBaseUnitsToUsd(activity.amount);
        return usd ? { sign: kind === 'deposit' ? 1 : -1, usd: usd.abs() } : null;
    }
    if (kind !== 'gacha' && kind !== 'buyback') return null;
    const usd = usdtBaseUnitsToUsd(activity.priceInUsdt ?? activity.totalAmount);
    if (!usd) return null;
    return { sign: kind === 'gacha' ? -1 : 1, usd: usd.abs() };
}
