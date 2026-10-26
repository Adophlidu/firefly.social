import { describe, expect, it } from 'vitest';

import { computeClaimAmount, toPolymarketClaimItem } from '#/helpers/polymarketClaim.js';
import type { PolymarketPosition } from '#/providers/types/Firefly.js';

const V2_TOKEN_ID = '452312848583266388373324160190187140051835877600158453279131187530910662657';

function position(overrides: Partial<PolymarketPosition>): PolymarketPosition {
    return {
        conditionId: '0xcondition',
        negRisk: false,
        isWin: true,
        shares: 12.345678,
        cur_price: 1,
        offset: 0,
        tokenId: V2_TOKEN_ID,
        ...overrides,
    } as PolymarketPosition;
}

describe('computeClaimAmount', () => {
    it('puts the share balance in 6-decimal units at the outcome index', () => {
        expect(computeClaimAmount({ shares: 12.345678, offset: 0 })).toEqual([12_345_678, 0]);
        expect(computeClaimAmount({ shares: 12.345678, offset: 1 })).toEqual([0, 12_345_678]);
    });

    it('rounds float noise instead of truncating a base unit away', () => {
        expect(computeClaimAmount({ shares: 0.29, offset: 0 })).toEqual([290_000, 0]);
    });

    it('returns undefined without a positive balance', () => {
        expect(computeClaimAmount({ shares: 0, offset: 0 })).toBeUndefined();
        expect(computeClaimAmount({ shares: Number.NaN, offset: 0 })).toBeUndefined();
    });
});

describe('toPolymarketClaimItem', () => {
    it('sends token_id and the share amount for a binary winning position', () => {
        expect(toPolymarketClaimItem(position({ offset: 1 }))).toEqual({
            condition_id: '0xcondition',
            token_id: V2_TOKEN_ID,
            negative_risk: false,
            amount: [0, 12_345_678],
        });
    });

    it('uses shares, not current value, for a lost neg-risk position', () => {
        expect(toPolymarketClaimItem(position({ negRisk: true, isWin: false, cur_price: 0, shares: 5 }))).toEqual({
            condition_id: '0xcondition',
            token_id: V2_TOKEN_ID,
            negative_risk: true,
            amount: [5_000_000, 0],
        });
    });

    it('omits token_id when the position has none', () => {
        expect(toPolymarketClaimItem(position({ tokenId: '' }))).not.toHaveProperty('token_id');
    });

    it('skips a position without a condition id', () => {
        expect(toPolymarketClaimItem(position({ conditionId: '' }))).toBeNull();
    });
});
