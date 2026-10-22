import { describe, expect, it } from 'vitest';

import { mapPolymarketV2ToLegacy, type PolymarketPositionV2 } from '#/providers/types/Firefly.js';

const closedBase: PolymarketPositionV2 = {
    conditionId: 'cond-closed-fw8116',
    title: 'Just ended market',
    slug: 'just-ended',
    outcome: 'Yes',
    outcomeIndex: 0,
    totalBought: 3,
    avgPrice: 0.4,
    timestamp: 1754000000,
};

const redeemableBase: PolymarketPositionV2 = {
    conditionId: 'cond-redeemable-fw8116',
    title: 'Won but unclaimed',
    slug: 'won-unclaimed',
    outcome: 'Yes',
    outcomeIndex: 1,
    size: 10,
    avgPrice: 0.3,
    totalBought: 10,
    currentValue: 4.2,
    cashPnl: 2,
    percentPnl: 66,
    redeemable: true,
};

describe('mapPolymarketV2ToLegacy — FW-8116 settlement confirming state', () => {
    it('closed row with realizedPnl null is confirming (no premature Lost pill)', () => {
        const legacy = mapPolymarketV2ToLegacy({ ...closedBase, realizedPnl: null, curPrice: null }, true);
        expect(legacy.isConfirming).toBe(true);
        expect(legacy.pnl).toBe(0);
        expect(legacy.isWin).toBe(false);
    });

    it('closed row with realizedPnl 0 (settled breakeven) is NOT confirming', () => {
        expect(mapPolymarketV2ToLegacy({ ...closedBase, realizedPnl: 0, curPrice: 0 }, true).isConfirming).toBe(false);
    });

    it('closed row with a computed realizedPnl is NOT confirming', () => {
        expect(mapPolymarketV2ToLegacy({ ...closedBase, realizedPnl: 1.2, curPrice: 1 }, true).isConfirming).toBe(
            false,
        );
    });

    it('closed row carrying redeemable/cashPnl keys still reads realizedPnl (FW-8328)', () => {
        const legacy = mapPolymarketV2ToLegacy(
            { ...closedBase, realizedPnl: 1.2, curPrice: 1, redeemable: false, cashPnl: 0, percentPnl: 0 },
            true,
        );
        expect(legacy.pnl).toBe(1.2);
        expect(legacy.isWin).toBe(true);
        expect(legacy.pnl_rate).toBeCloseTo(1);
    });

    it('ordinary open position with a mid curPrice is NOT confirming (isCurrent misfire guard)', () => {
        // Every current-endpoint row carries the redeemable key; only redeemable === true may
        // enter the confirming branch, or all open positions would be flagged.
        const open = { ...redeemableBase, conditionId: 'cond-open-fw8116', redeemable: false, curPrice: 0.6 };
        expect(mapPolymarketV2ToLegacy(open, false).isConfirming).toBe(false);
    });

    it('redeemable row with a mid curPrice is confirming until it snaps to 0/1', () => {
        expect(mapPolymarketV2ToLegacy({ ...redeemableBase, curPrice: 0.42 }, false).isConfirming).toBe(true);
    });

    it('redeemable row whose curPrice snapped to exactly 0 or 1 is NOT confirming', () => {
        expect(mapPolymarketV2ToLegacy({ ...redeemableBase, curPrice: 0 }, false).isConfirming).toBe(false);
        expect(mapPolymarketV2ToLegacy({ ...redeemableBase, curPrice: 1 }, false).isConfirming).toBe(false);
    });

    it('redeemable row without a curPrice is confirming', () => {
        expect(mapPolymarketV2ToLegacy({ ...redeemableBase, curPrice: null }, false).isConfirming).toBe(true);
    });
});
