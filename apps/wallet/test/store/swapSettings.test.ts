import { createStore } from 'jotai';
import { describe, expect, it, vi } from 'vitest';

import { getSlippagePercent, isValidSlippage, setSlippageAtom, slippageAtom } from '#/store/swap/swapSettings.js';

const mocks = vi.hoisted(() => ({
    request: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_NOTIFY: 'firefly_wallet_notify' },
    iframeBridgeProvider: { request: mocks.request },
}));

describe('getSlippagePercent', () => {
    it('resolves auto to the 1% default aligned with the backend OKX default', () => {
        expect(getSlippagePercent('auto')).toBe(1);
    });

    it('passes custom values through unchanged', () => {
        expect(getSlippagePercent(2.5)).toBe(2.5);
        expect(getSlippagePercent(100)).toBe(100);
    });
});

describe('isValidSlippage', () => {
    it.each([
        [0.49, false],
        [0.5, true],
        [1, true],
        [50, true],
        [100, true],
        [100.5, false],
        [0, false],
        [-1, false],
        [1.23, true],
        [1.234, false],
        [Number.NaN, false],
    ])('isValidSlippage(%p) returns %p', (value, expected) => {
        expect(isValidSlippage(value)).toBe(expected);
    });
});

describe('setSlippageAtom', () => {
    it('persists a custom 0.5% slippage instead of silently dropping it', () => {
        const store = createStore();
        store.set(setSlippageAtom, 0.5);
        expect(store.get(slippageAtom)).toBe(0.5);
    });

    it('rejects values outside the 0.5-100 range without clobbering the current slippage', () => {
        const store = createStore();
        store.set(setSlippageAtom, 2);
        store.set(setSlippageAtom, 0.1);
        expect(store.get(slippageAtom)).toBe(2);
    });

    it('toggles back to auto', () => {
        const store = createStore();
        store.set(setSlippageAtom, 2);
        expect(store.get(slippageAtom)).toBe(2);
        store.set(setSlippageAtom, 'auto');
        expect(store.get(slippageAtom)).toBe('auto');
    });
});
