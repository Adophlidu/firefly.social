import { BigNumber } from 'bignumber.js';
import { describe, expect, it } from 'vitest';

import { getBetDepositShortfall } from '#/helpers/getBetDepositShortfall.js';

function shortfall(spend: number, bets: number, wallet: number, hasAccount = true) {
    return getBetDepositShortfall({
        spendUsd: BigNumber(spend),
        betsBalance: BigNumber(bets),
        walletBalance: BigNumber(wallet),
        hasAccount,
    })?.toNumber();
}

describe('getBetDepositShortfall', () => {
    it('is null when the predict balance covers the order', () => {
        expect(shortfall(10, 10, 0)).toBeUndefined();
        expect(shortfall(10, 20, 0)).toBeUndefined();
    });

    it('is null when Quick Buy can cover the rest from the wallet', () => {
        expect(shortfall(10, 4, 6)).toBeUndefined();
    });

    it('is what the predict balance and the wallet together miss', () => {
        expect(shortfall(10, 4, 3)).toBe(3);
        expect(shortfall(10, 0, 0)).toBe(10);
    });

    it('ignores the wallet without an account, which Quick Buy cannot reach', () => {
        expect(shortfall(10, 0, 50, false)).toBe(10);
    });

    it('is null for an empty or invalid order', () => {
        expect(shortfall(0, 0, 0)).toBeUndefined();
        expect(shortfall(Number.NaN, 0, 0)).toBeUndefined();
    });
});
