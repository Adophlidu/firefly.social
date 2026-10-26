import type { PolymarketClaimV2Item, PolymarketPosition } from '#/providers/types/Firefly.js';

/**
 * Computes the claim amount for a Polymarket position: the share balance in 6-decimal base units
 * at the outcome index, the other slot 0.
 *
 * Protocol v2 positions redeem through `Router.redeem(conditionId, outcomeIndex, amount)`, which
 * burns `amount` shares, so the backend rejects a v2 claim without it for every market type.
 * v1 positions redeem the whole balance with `redeemPositions` and the backend ignores it.
 */
export function computeClaimAmount(pos: { shares: number; offset: number }): [number, number] | undefined {
    const shares = Number(pos.shares);
    if (!Number.isFinite(shares) || shares <= 0) return undefined;

    const val = Math.round(shares * 1_000_000);
    if (val <= 0) return undefined;
    return pos.offset === 0 ? [val, 0] : [0, val];
}

export function toPolymarketClaimItem(position: PolymarketPosition): PolymarketClaimV2Item | null {
    if (!position.conditionId) return null;

    const amount = computeClaimAmount({
        shares: Number(position.shares),
        offset: Number(position.offset ?? 0),
    });

    return {
        condition_id: position.conditionId,
        negative_risk: Boolean(position.negRisk),
        // The backend picks the redeem path (v2 Router or v1 CTF) from the token id.
        ...(position.tokenId ? { token_id: position.tokenId } : {}),
        ...(amount ? { amount } : {}),
    };
}
