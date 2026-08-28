import { describe, expect, it } from 'vitest';

import {
    applyCorrectionsToResponse,
    applyMarketSellToBalanceData,
    type PolymarketBalanceCacheData,
    type SoldValueCorrection,
    reconcileBalanceCorrections,
} from '#/helpers/polymarketBalanceCorrections.js';

const WALLET = '0xabc0000000000000000000000000000000000abc';
const T0 = 1_700_000_000_000;

function seedCorrection(overrides: Partial<SoldValueCorrection> = {}): SoldValueCorrection {
    return { valueUsd: 3, baselinePositionBalance: 5, createdAt: T0, ...overrides };
}

function rawBalance(overrides: Partial<PolymarketBalanceCacheData> = {}): PolymarketBalanceCacheData {
    return { wallet: WALLET, balance: 12, cash_balance: 7, position_balance: 5, ...overrides };
}

describe('applyMarketSellToBalanceData', () => {
    it('full sell: adds proceeds to cash, removes sold value from position, rebalances total', () => {
        const next = applyMarketSellToBalanceData(
            rawBalance(),
            { wallet: WALLET, proceedsUsd: 3.08, soldValueUsd: 3 },
            T0,
        );
        expect(next.cash_balance).toBe(7 + 3.08);
        expect(next.position_balance).toBe(2);
        expect(next.balance).toBe(7 + 3.08 + 2);
        expect(next.corrections).toEqual([{ valueUsd: 3, baselinePositionBalance: 5, createdAt: T0 }]);
    });

    it('partial sell: removes only the sold share of the position value', () => {
        const next = applyMarketSellToBalanceData(
            rawBalance(),
            { wallet: WALLET, proceedsUsd: 1, soldValueUsd: 1.5 },
            T0,
        );
        expect(next.position_balance).toBe(3.5);
        expect(next.cash_balance).toBe(8);
        expect(next.balance).toBe(11.5);
        expect(next.corrections).toEqual([{ valueUsd: 1.5, baselinePositionBalance: 5, createdAt: T0 }]);
    });

    it('seeds a zeroed cache entry when none exists (deep-link sell) with a null baseline', () => {
        const next = applyMarketSellToBalanceData(undefined, { wallet: WALLET, proceedsUsd: 2, soldValueUsd: 2.5 }, T0);
        expect(next.wallet).toBe(WALLET);
        expect(next.cash_balance).toBe(2);
        expect(next.position_balance).toBe(0);
        expect(next.balance).toBe(2);
        expect(next.corrections).toEqual([{ valueUsd: 2.5, baselinePositionBalance: null, createdAt: T0 }]);
    });

    it('clamps the adjusted position at 0 when selling more than the cached position', () => {
        const next = applyMarketSellToBalanceData(
            rawBalance(),
            { wallet: WALLET, proceedsUsd: 5, soldValueUsd: 9 },
            T0,
        );
        expect(next.position_balance).toBe(0);
        expect(next.balance).toBe(next.cash_balance);
    });

    it('skips pushing a correction when soldValueUsd <= 0 but still applies proceeds', () => {
        const next = applyMarketSellToBalanceData(
            rawBalance(),
            { wallet: WALLET, proceedsUsd: 1.2, soldValueUsd: 0 },
            T0,
        );
        expect(next.cash_balance).toBe(8.2);
        expect(next.position_balance).toBe(5);
        expect(next.balance).toBe(13.2);
        expect(next.corrections).toEqual([]);
    });

    it('latches the baseline from the un-adjusted position (un-adjusts existing corrections)', () => {
        const first = applyMarketSellToBalanceData(
            rawBalance(),
            { wallet: WALLET, proceedsUsd: 1, soldValueUsd: 2 },
            T0,
        );
        // Display position is now 3, but the raw baseline was 5 — a second sell must
        // latch 5 (not 3) so a fast indexer can still clear both corrections.
        const second = applyMarketSellToBalanceData(
            first,
            { wallet: WALLET, proceedsUsd: 1, soldValueUsd: 1 },
            T0 + 100,
        );
        expect(second.position_balance).toBe(2);
        expect(second.cash_balance).toBe(9);
        expect(second.corrections).toEqual([
            { valueUsd: 2, baselinePositionBalance: 5, createdAt: T0 },
            { valueUsd: 1, baselinePositionBalance: 5, createdAt: T0 + 100 },
        ]);
    });
});

describe('reconcileBalanceCorrections', () => {
    it('clears immediately when the indexer was already fast (raw below creation-time baseline)', () => {
        // Sold 3 of a 5 baseline; raw fetch already reflects the sell.
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 7, cash_balance: 7, position_balance: 2 },
                [seedCorrection()],
                T0 + 1000,
            ),
        ).toEqual([]);
    });

    it('keeps the correction while the indexer still lags (mid-lag)', () => {
        const correction = seedCorrection();
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 12, cash_balance: 7, position_balance: 5 },
                [correction],
                T0 + 1000,
            ),
        ).toEqual([correction]);
    });

    it('clears via the 0.5 threshold: raw dropped by at least half the sold value', () => {
        // baseline 5, value 3 → clears at raw <= 3.5; price drift to 3.6 must NOT clear.
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 10.6, cash_balance: 7, position_balance: 3.6 },
                [seedCorrection()],
                T0 + 1000,
            ),
        ).toEqual([seedCorrection()]);
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 10.5, cash_balance: 7, position_balance: 3.5 },
                [seedCorrection()],
                T0 + 1000,
            ),
        ).toEqual([]);
    });

    it('clears everything on full liquidation (raw position balance 0)', () => {
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 7, cash_balance: 7, position_balance: 0 },
                [seedCorrection({ valueUsd: 0.1 })],
                T0 + 1000,
            ),
        ).toEqual([]);
    });

    it('drops corrections older than the TTL in favor of the server truth', () => {
        const correction = seedCorrection();
        // Still lagging, but 121s old.
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 12, cash_balance: 7, position_balance: 5 },
                [correction],
                T0 + 121_000,
            ),
        ).toEqual([]);
        // 120s sharp is still within the TTL.
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 12, cash_balance: 7, position_balance: 5 },
                [correction],
                T0 + 120_000,
            ),
        ).toEqual([correction]);
    });

    it('latches a null (deep-link seed) baseline from the first lagging raw fetch', () => {
        const seeded = seedCorrection({ baselinePositionBalance: null, valueUsd: 2.5 });
        // First fetch after the sell still lags the indexer → raw shows the pre-sell position.
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 17, cash_balance: 7, position_balance: 10 },
                [seeded],
                T0 + 1000,
            ),
        ).toEqual([{ ...seeded, baselinePositionBalance: 10 }]);
    });

    it('deep-link correction clears once the indexer catches up below the latched baseline', () => {
        // Sold 2.5 of a 10 baseline; latched baseline 10; indexer catches up → raw 7.5.
        const latched = seedCorrection({ baselinePositionBalance: 10, valueUsd: 2.5, createdAt: T0 });
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 14.5, cash_balance: 7, position_balance: 7.5 },
                [latched],
                T0 + 5000,
            ),
        ).toEqual([]);
    });

    it('clears a null-baseline correction on full liquidation (raw position 0)', () => {
        const seeded = seedCorrection({ baselinePositionBalance: null });
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 7, cash_balance: 7, position_balance: 0 },
                [seeded],
                T0 + 1000,
            ),
        ).toEqual([]);
    });

    it('accumulates and preserves ordering across multi-sells', () => {
        // Mid-lag: the indexer reflects neither sell, so raw still equals the baseline.
        const first = seedCorrection({ valueUsd: 2, baselinePositionBalance: 6, createdAt: T0 });
        const second = seedCorrection({ valueUsd: 1, baselinePositionBalance: 6, createdAt: T0 + 500 });
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 15, cash_balance: 9, position_balance: 6 },
                [first, second],
                T0 + 1000,
            ),
        ).toEqual([first, second]);
    });

    it('clears corrections independently: one threshold met, the other not', () => {
        // Same baseline 10: small sell (1) clears at raw <= 9.5, large sell (8) at raw <= 6.
        // Raw 8 sits between the two thresholds.
        const small = seedCorrection({ valueUsd: 1, baselinePositionBalance: 10, createdAt: T0 });
        const large = seedCorrection({ valueUsd: 8, baselinePositionBalance: 10, createdAt: T0 });
        expect(
            reconcileBalanceCorrections(
                { wallet: WALLET, balance: 13, cash_balance: 5, position_balance: 8 },
                [large, small],
                T0 + 1000,
            ),
        ).toEqual([large]);
    });
});

describe('applyCorrectionsToResponse', () => {
    it('projects display fields off the raw response without double-subtracting (idempotent)', () => {
        const corrections = [seedCorrection({ valueUsd: 2 }), seedCorrection({ valueUsd: 1.5 })];
        const raw = { wallet: WALLET, balance: 15, cash_balance: 7, position_balance: 8 };
        const adjusted = applyCorrectionsToResponse(raw, corrections);
        expect(adjusted.position_balance).toBe(4.5);
        expect(adjusted.balance).toBe(11.5);
        // Re-applying to the same raw response yields the same numbers.
        expect(applyCorrectionsToResponse(raw, corrections)).toEqual(adjusted);
        // Does not mutate the raw response.
        expect(raw.position_balance).toBe(8);
    });

    it('clamps at 0 when corrections exceed the lagging raw position value', () => {
        const adjusted = applyCorrectionsToResponse(
            { wallet: WALLET, balance: 5, cash_balance: 4, position_balance: 1 },
            [seedCorrection({ valueUsd: 3 })],
        );
        expect(adjusted.position_balance).toBe(0);
        expect(adjusted.balance).toBe(4);
    });

    it('returns the raw response unchanged without corrections', () => {
        const raw = rawBalance();
        expect(applyCorrectionsToResponse(raw, undefined)).toBe(raw);
        expect(applyCorrectionsToResponse(raw, [])).toBe(raw);
    });
});
