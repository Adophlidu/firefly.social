import type { GachaPullSession, GachaStreamEvent } from '@dimensiondev/renaiss/types';

/** Fields every Renaiss v2 pull event carries (`GachaV2PullStreamEvent`), as the pull session relays them. */
const V2_BASE = {
    buyerWalletAddress: '0xf3056a20c8d4de338c47eee4e68aa6e6212ba538',
    packId: '3e8b0000-0000-4000-8000-000000000000',
    nonce: '1',
    numOfTokens: 1,
    message: '',
};

export const V2_PERMIT_FUND_TX_HASH = '0x01f4';

/** A v2 `draws_resolved` draw: ids on the draw, the card under `collectible`. */
export function v2Draw(tokenId: string, tier = 'C') {
    return {
        settlementId: `0xsettle-${tokenId}`,
        tokenId,
        releaseTxHash: null,
        buybackTxHash: null,
        collectible: {
            name: `Card ${tokenId}`,
            frontImageUrl: `https://x/${tokenId}.png`,
            imageUrl: `https://x/${tokenId}-image.png`,
            tier,
            buybackBaseValueInUSD: '2800',
            snapshotBuybackValueInUsdt: '23800000000000000000',
        },
    };
}

/** The v2 stage events before the draws resolve, in order. */
export const V2_STAGE_EVENTS: GachaStreamEvent[] = [
    { event: 'pull_started', data: { ...V2_BASE } },
    { event: 'payment_queued', data: { ...V2_BASE } },
    { event: 'payment_submitting', data: { ...V2_BASE } },
    { event: 'payment_confirmed', data: { ...V2_BASE, permitFundTxHash: V2_PERMIT_FUND_TX_HASH } },
];

export function v2DrawsResolvedEvent(draws: Array<ReturnType<typeof v2Draw>>): GachaStreamEvent {
    return {
        event: 'draws_resolved',
        data: {
            ...V2_BASE,
            numOfTokens: draws.length,
            status: 'RESOLVED',
            packName: 'PANDORA 48',
            pulledAt: '2026-10-13T05:46:27.000Z',
            permitFundTxHash: V2_PERMIT_FUND_TX_HASH,
            draws,
        },
    };
}

/** The events of a full successful v2 pull. */
export function v2PullEvents(draws: Array<ReturnType<typeof v2Draw>>): GachaStreamEvent[] {
    return [...V2_STAGE_EVENTS, v2DrawsResolvedEvent(draws)];
}

/** A `GET gacha/pull/sessions/:sessionId` answer. */
export function pullSession(
    status: GachaPullSession['status'],
    events: GachaStreamEvent[] = [],
    error: string | null = null,
): GachaPullSession {
    return { sessionId: '3fa85f64-5717-4562-b3fc-2c963f66afa6', status, events, error };
}
