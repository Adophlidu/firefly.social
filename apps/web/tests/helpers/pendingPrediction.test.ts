import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { consumePendingPrediction, savePendingPrediction } from '#/helpers/pendingPrediction.js';

const MINUTE = 60 * 1000;

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
        removeItem: (key: string) => void map.delete(key),
    };
}

function stubPage(pathname: string, sessionStorage: unknown = createStorage()) {
    vi.stubGlobal('window', { location: { pathname }, sessionStorage });
    vi.stubGlobal('location', { pathname });
}

describe('pending prediction', () => {
    beforeEach(() => stubPage('/polymarket/event/fed'));
    afterEach(() => vi.unstubAllGlobals());

    it('reopens once with the same market and outcome', () => {
        savePendingPrediction('fed-cut', { outcome: 1, type: 'limit', limitPrice: 0.27 }, 1000);

        expect(consumePendingPrediction('/polymarket/event/fed', 2000)).toEqual({
            slug: 'fed-cut',
            options: { outcome: 1, type: 'limit', limitPrice: 0.27 },
        });
        expect(consumePendingPrediction('/polymarket/event/fed', 2000)).toBeNull();
    });

    it('waits on another page, such as the signup flow', () => {
        savePendingPrediction('fed-cut', { outcome: 0 }, 1000);

        expect(consumePendingPrediction('/signup', 2000)).toBeNull();
        expect(consumePendingPrediction('/polymarket/event/fed', 3000)).not.toBeNull();
    });

    it('matches the page across locales', () => {
        stubPage('/zh-Hans/polymarket/event/fed');
        savePendingPrediction('fed-cut', { outcome: 0 }, 1000);

        expect(consumePendingPrediction('/polymarket/event/fed', 2000)).not.toBeNull();
    });

    it('drops a Buy older than 30 minutes', () => {
        savePendingPrediction('fed-cut', { outcome: 0 }, 0);

        expect(consumePendingPrediction('/polymarket/event/fed', 30 * MINUTE + 1)).toBeNull();
        expect(consumePendingPrediction('/polymarket/event/fed', 0)).toBeNull();
    });

    it('survives blocked or broken storage', () => {
        stubPage('/polymarket/event/fed', {
            getItem: () => {
                throw new Error('blocked');
            },
            setItem: () => {
                throw new Error('blocked');
            },
        });

        expect(() => savePendingPrediction('fed-cut', {}, 0)).not.toThrow();
        expect(consumePendingPrediction('/polymarket/event/fed', 0)).toBeNull();
    });

    it('ignores corrupted data', () => {
        const storage = createStorage();
        storage.setItem('firefly:pending-prediction', 'not json');
        stubPage('/polymarket/event/fed', storage);

        expect(consumePendingPrediction('/polymarket/event/fed', 0)).toBeNull();
    });
});
