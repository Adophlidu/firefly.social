import { beforeEach, describe, expect, test, vi } from 'vitest';

import { PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';

import { getPredictionPositionList, mapV2ToUI } from '#/services/getPredictionPositionList.js';
import type { PolymarketPositionV2Data } from '#/providers/types/Firefly.js';

const { getCurrentPositionsMock, getRedeemablePositionsMock, getClosedPositionsMock, getHistoryListMock } = vi.hoisted(
    () => ({
        getCurrentPositionsMock: vi.fn(),
        getRedeemablePositionsMock: vi.fn(),
        getClosedPositionsMock: vi.fn(),
        getHistoryListMock: vi.fn(),
    }),
);

vi.mock('#/providers/firefly/prediction/getCurrentPositions.js', () => ({
    getCurrentPositions: getCurrentPositionsMock,
}));
vi.mock('#/providers/firefly/prediction/getRedeemablePositions.js', () => ({
    getRedeemablePositions: getRedeemablePositionsMock,
}));
vi.mock('#/providers/firefly/prediction/getClosedPositions.js', () => ({
    getClosedPositions: getClosedPositionsMock,
}));
// Not under test here, but mocked so importing the module under test stays side-effect free.
vi.mock('#/providers/firefly/prediction/getPredictionHistoryList.js', () => ({
    getPredictionHistoryList: getHistoryListMock,
}));

const ADDRESS = '0xf5335e5dd5B30772c2D7CA53065cb9670cdc455b';

const openHigh: PolymarketPositionV2Data = {
    conditionId: 'cond-open-high',
    title: 'Open high-value position',
    slug: 'open-high',
    outcome: 'Yes',
    outcomeIndex: 0,
    size: 10,
    avgPrice: 0.5,
    totalBought: 10,
    currentValue: 6,
    curPrice: 0.6,
    cashPnl: 1,
    percentPnl: 20,
    redeemable: false,
};

const openLow: PolymarketPositionV2Data = {
    ...openHigh,
    conditionId: 'cond-open-low',
    slug: 'open-low',
    size: 5,
    avgPrice: 0.2,
    totalBought: 5,
    currentValue: 0.5,
    curPrice: 0.1,
    cashPnl: -0.5,
    percentPnl: -50,
};

const wonClaimable: PolymarketPositionV2Data = {
    conditionId: 'cond-won-claimable',
    title: 'Will Spain win on 2026-07-02?',
    slug: 'will-spain-win',
    outcome: 'Yes',
    outcomeIndex: 1,
    size: 1.3468,
    avgPrice: 0.1,
    totalBought: 1.3468,
    currentValue: 1.34,
    curPrice: 1,
    cashPnl: 0.34,
    percentPnl: 250,
    redeemable: true,
    negativeRisk: true,
    asset: 'token-won-claimable',
};

function pageableOf(rows: PolymarketPositionV2Data[], nextId?: string) {
    return createPageable(
        rows,
        createIndicator(undefined, '0'),
        nextId ? createIndicator(undefined, nextId) : undefined,
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    getRedeemablePositionsMock.mockResolvedValue([]);
});

describe('getPredictionPositionList — Polymarket current list', () => {
    test('merges redeemable rows into the first page, sorted by current_value DESC', async () => {
        getCurrentPositionsMock.mockResolvedValue(pageableOf([openHigh, openLow], '20'));
        getRedeemablePositionsMock.mockResolvedValue([wonClaimable]);

        const result = await getPredictionPositionList(PredictionPlatform.Polymarket, {
            address: ADDRESS,
            positionType: 'current',
            includeClaimable: true,
        });

        expect(result.data.map((x) => x.conditionId)).toEqual([
            'cond-open-high',
            'cond-won-claimable',
            'cond-open-low',
        ]);
        // Pagination keeps following the open-positions cursor.
        expect(result.nextIndicator?.id).toBe('20');

        const claimable = result.data[1];
        expect(claimable).toMatchObject({
            isClaimable: true,
            is_closed: false,
            IsClaim: false,
            shares: 1.3468,
            isWin: true,
            current_value: 1.34,
            // Claim deep-link payload parity with apps/wallet's legacy position shape.
            negRisk: true,
            offset: 1,
            tokenId: 'token-won-claimable',
        });
        // Open rows stay non-claimable (they get the Sell button, not Claim).
        expect(result.data[0]?.isClaimable).toBe(false);
        expect(result.data[2]?.isClaimable).toBe(false);
    });

    test('a redeemable fetch failure degrades to open positions only', async () => {
        getCurrentPositionsMock.mockResolvedValue(pageableOf([openHigh, openLow], '20'));
        getRedeemablePositionsMock.mockRejectedValue(new Error('network hiccup'));

        const result = await getPredictionPositionList(PredictionPlatform.Polymarket, {
            address: ADDRESS,
            positionType: 'current',
            includeClaimable: true,
        });

        expect(result.data.map((x) => x.conditionId)).toEqual(['cond-open-high', 'cond-open-low']);
        expect(result.nextIndicator?.id).toBe('20');
    });

    test('does not refetch redeemable rows on subsequent pages', async () => {
        getCurrentPositionsMock.mockResolvedValue(pageableOf([openLow]));

        const result = await getPredictionPositionList(PredictionPlatform.Polymarket, {
            address: ADDRESS,
            positionType: 'current',
            includeClaimable: true,
            indicator: createIndicator(undefined, '20'),
        });

        expect(getRedeemablePositionsMock).not.toHaveBeenCalled();
        expect(result.data.map((x) => x.conditionId)).toEqual(['cond-open-low']);
    });

    test('without includeClaimable the redeemable provider stays untouched (other consumers)', async () => {
        getCurrentPositionsMock.mockResolvedValue(pageableOf([openHigh]));

        const result = await getPredictionPositionList(PredictionPlatform.Polymarket, {
            address: ADDRESS,
            positionType: 'current',
        });

        expect(getRedeemablePositionsMock).not.toHaveBeenCalled();
        expect(getCurrentPositionsMock).toHaveBeenCalledTimes(1);
        expect(result.data.map((x) => x.conditionId)).toEqual(['cond-open-high']);
    });
});

describe('getPredictionPositionList — Polymarket closed list', () => {
    test('maps settled rows only and keeps the shares > 0 filter', async () => {
        const closedRow: PolymarketPositionV2Data = {
            conditionId: 'cond-closed',
            title: 'Settled and redeemed',
            slug: 'settled-redeemed',
            outcome: 'No',
            outcomeIndex: 1,
            totalBought: 3,
            avgPrice: 0.4,
            curPrice: 1,
            realizedPnl: 1.2,
            timestamp: 1754000000,
        };
        const dustRow: PolymarketPositionV2Data = {
            ...closedRow,
            conditionId: 'cond-dust',
            totalBought: 0,
        };
        getClosedPositionsMock.mockResolvedValue(pageableOf([closedRow, dustRow]));

        const result = await getPredictionPositionList(PredictionPlatform.Polymarket, {
            address: ADDRESS,
            positionType: 'closed',
            sortBy: 'TIMESTAMP',
            sortDirection: 'DESC',
        });

        expect(getRedeemablePositionsMock).not.toHaveBeenCalled();
        expect(getCurrentPositionsMock).not.toHaveBeenCalled();
        expect(getClosedPositionsMock).toHaveBeenCalledWith(
            expect.objectContaining({ address: ADDRESS, sortBy: 'TIMESTAMP', sortDirection: 'DESC' }),
        );
        expect(result.data.map((x) => x.conditionId)).toEqual(['cond-closed']);
        expect(result.data[0]).toMatchObject({ is_closed: true, isClaimable: false, shares: 3 });
    });
});

describe('mapV2ToUI — FW-8116 settlement confirming state', () => {
    const closedBase: PolymarketPositionV2Data = {
        conditionId: 'cond-closed-fw8116',
        title: 'Just ended market',
        slug: 'just-ended',
        outcome: 'Yes',
        outcomeIndex: 0,
        totalBought: 3,
        avgPrice: 0.4,
        timestamp: 1754000000,
    };

    test('closed row with realizedPnl null is confirming (no premature Lost pill)', () => {
        const ui = mapV2ToUI({ ...closedBase, realizedPnl: null, curPrice: null }, true);
        expect(ui.isConfirming).toBe(true);
        expect(ui.pnl).toBe(0);
        expect(ui.isWin).toBe(false);
    });

    test('closed row with realizedPnl 0 (settled breakeven) is NOT confirming', () => {
        const ui = mapV2ToUI({ ...closedBase, realizedPnl: 0, curPrice: 0 }, true);
        expect(ui.isConfirming).toBe(false);
    });

    test('closed row with a computed realizedPnl is NOT confirming', () => {
        const ui = mapV2ToUI({ ...closedBase, realizedPnl: 1.2, curPrice: 1 }, true);
        expect(ui.isConfirming).toBe(false);
    });

    test('closed row carrying redeemable/cashPnl keys still reads realizedPnl (FW-8328)', () => {
        const ui = mapV2ToUI(
            { ...closedBase, realizedPnl: 1.2, curPrice: 1, redeemable: false, cashPnl: 0, percentPnl: 0 },
            true,
        );
        expect(ui.pnl).toBe(1.2);
        expect(ui.isWin).toBe(true);
        expect(ui.pnl_rate).toBeCloseTo(1);
    });

    test('ordinary open position with a mid curPrice is NOT confirming (isCurrent misfire guard)', () => {
        // Every current-endpoint row carries the redeemable key; only redeemable === true may
        // enter the confirming branch, or all open positions would be flagged.
        const ui = mapV2ToUI({ ...openHigh, redeemable: false, curPrice: 0.6 }, false);
        expect(ui.isConfirming).toBe(false);
    });

    test('redeemable row with a mid curPrice is confirming until it snaps to 0/1', () => {
        const ui = mapV2ToUI({ ...wonClaimable, curPrice: 0.42 }, false);
        expect(ui.isConfirming).toBe(true);
    });

    test('redeemable row whose curPrice snapped to exactly 0 or 1 is NOT confirming', () => {
        expect(mapV2ToUI({ ...wonClaimable, curPrice: 0 }, false).isConfirming).toBe(false);
        expect(mapV2ToUI({ ...wonClaimable, curPrice: 1 }, false).isConfirming).toBe(false);
    });
});
