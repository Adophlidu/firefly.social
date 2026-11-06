import BigNumber from 'bignumber.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    clearPerpsOrderDraft,
    getPerpsDepositWaitDeadline,
    getPerpsMarginShortfall,
    markPerpsOrderDraftDeposited,
    markPerpsOrderDraftReturned,
    readPerpsOrderDraft,
    savePerpsOrderDraft,
} from '#/helpers/perpsOrderDraft.js';

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
        removeItem: (key: string) => void map.delete(key),
    };
}

const target = { coin: 'BTC', openId: 'open-1' };
const draft = {
    direction: 'sell' as const,
    sizeInput: '25',
    sizeUnit: 'USDC' as const,
    sizePercentage: 0,
    orderType: 'limit' as const,
    limitPrice: '64000',
    reduceOnly: false,
    hasTpSl: true,
    takeProfitPrice: '60000',
    stopLossPrice: '66000',
    tpSlMethod: 'ratio' as const,
};
const restored = { ...draft, availableBeforeDeposit: '0.0', depositedAt: undefined };

describe('perps order draft', () => {
    beforeEach(() => {
        vi.stubGlobal('window', { sessionStorage: createStorage() });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('restores the draft, side included, for the same opening of the form until cleared', () => {
        savePerpsOrderDraft(target, draft, '0.0', 1000);

        expect(readPerpsOrderDraft(target, 2000)).toEqual(restored);

        clearPerpsOrderDraft();
        expect(readPerpsOrderDraft(target, 2000)).toBeNull();
    });

    it('leaves a new intent alone: another opening or market starts clean', () => {
        savePerpsOrderDraft(target, draft, '0.0', 1000);

        expect(readPerpsOrderDraft({ coin: 'BTC', openId: 'open-2' }, 2000)).toBeNull();
        expect(readPerpsOrderDraft({ coin: 'BTC' }, 2000)).toBeNull();
        expect(readPerpsOrderDraft({ coin: 'ETH', openId: 'open-1' }, 2000)).toBeNull();
    });

    it('ignores a draft older than thirty minutes', () => {
        savePerpsOrderDraft(target, draft, '0.0', 0);

        expect(readPerpsOrderDraft(target, 30 * 60 * 1000 + 1)).toBeNull();
    });

    it('does nothing without storage', () => {
        vi.stubGlobal('window', undefined);

        savePerpsOrderDraft(target, draft, '0.0');
        expect(readPerpsOrderDraft(target)).toBeNull();
        expect(markPerpsOrderDraftDeposited()).toBe(false);
    });

    it('claims a deposit started from the form, once', () => {
        savePerpsOrderDraft(target, draft, '0.0', 1000);

        expect(markPerpsOrderDraftDeposited(2000)).toBe(true);
        expect(readPerpsOrderDraft(target, 3000)).toEqual({ ...restored, depositedAt: 2000 });
        expect(markPerpsOrderDraftDeposited(3000)).toBe(false);
    });

    it('does not claim a deposit from elsewhere after the user backed out to the form', () => {
        savePerpsOrderDraft(target, draft, '0.0', 1000);

        markPerpsOrderDraftReturned(1500);

        expect(markPerpsOrderDraftDeposited(2000)).toBe(false);
        expect(readPerpsOrderDraft(target, 2000)).toEqual(restored);
    });

    it('does not claim a deposit without a fresh draft', () => {
        expect(markPerpsOrderDraftDeposited(1000)).toBe(false);

        savePerpsOrderDraft(target, draft, '0.0', 0);
        expect(markPerpsOrderDraftDeposited(30 * 60 * 1000 + 1)).toBe(false);
    });

    it('stops waiting three minutes after the deposit', () => {
        expect(getPerpsDepositWaitDeadline(1000)).toBe(1000 + 3 * 60 * 1000);
    });
});

describe('getPerpsMarginShortfall', () => {
    it('is the required margin minus the available balance', () => {
        expect(getPerpsMarginShortfall(new BigNumber(30), '12.5')?.toFixed()).toBe('17.5');
    });

    it('is the whole margin for an empty or negative balance', () => {
        expect(getPerpsMarginShortfall(new BigNumber(30), '0')?.toFixed()).toBe('30');
        expect(getPerpsMarginShortfall(new BigNumber(30), '-5')?.toFixed()).toBe('30');
    });

    it('is null when the balance covers the order or is unknown', () => {
        expect(getPerpsMarginShortfall(new BigNumber(30), '30')).toBeNull();
        expect(getPerpsMarginShortfall(new BigNumber(30), undefined)).toBeNull();
    });
});
