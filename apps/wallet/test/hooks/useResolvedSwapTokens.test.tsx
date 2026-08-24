/// @vitest-environment jsdom

import { createStore, Provider } from 'jotai';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useResolvedSwapTokens } from '#/hooks/swap/useResolvedSwapTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';
import {
    fromAddressAtom,
    fromChainIdAtom,
    fromStockTokenAtom,
    fromTokenKindAtom,
    toAddressAtom,
    toChainIdAtom,
    toStockTokenAtom,
    toTokenKindAtom,
} from '#/store/swap/swapState.js';

const mocks = vi.hoisted(() => ({
    tokenDetail: null as SwapToken | null,
    rwaIdentity: {
        data: undefined as SwapToken | null | undefined,
        isError: false,
        isPending: false,
        isSuccess: false,
    },
}));

vi.mock('#/hooks/swap/useSwapTokenDetail.js', () => ({
    useSwapTokenDetail: ({ address }: { address?: string }) => ({
        data: address === mocks.tokenDetail?.address ? mocks.tokenDetail : undefined,
    }),
}));

vi.mock('#/hooks/swap/useRwaTokens.js', () => ({
    useRwaTokenByIdentity: ({ enabled }: { enabled?: boolean }) =>
        enabled ? mocks.rwaIdentity : { data: undefined, isError: false, isPending: false, isSuccess: false },
}));

const genericToken: SwapToken = {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    chainId: 1,
};

type HookResult = ReturnType<typeof useResolvedSwapTokens>;
let currentResult: HookResult | undefined;
let root: Root;
let testStore: ReturnType<typeof createStore>;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness() {
    currentResult = useResolvedSwapTokens();
    return null;
}

async function renderHook() {
    await act(async () => {
        root.render(createElement(Provider, { store: testStore }, createElement(Harness)));
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    mocks.tokenDetail = genericToken;
    mocks.rwaIdentity = {
        data: undefined,
        isError: false,
        isPending: false,
        isSuccess: false,
    };
    testStore = createStore();
    testStore.set(fromAddressAtom, genericToken.address);
    testStore.set(fromChainIdAtom, genericToken.chainId);
    testStore.set(fromStockTokenAtom, null);
    testStore.set(fromTokenKindAtom, 'unknown');
    testStore.set(toAddressAtom, '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee');
    testStore.set(toChainIdAtom, 1);
    testStore.set(toStockTokenAtom, null);
    testStore.set(toTokenKindAtom, 'crypto');
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    currentResult = undefined;
});

describe('useResolvedSwapTokens unknown token recovery', () => {
    it('keeps a successful generic detail visible when RWA identity lookup fails closed', async () => {
        mocks.rwaIdentity = {
            data: undefined,
            isError: true,
            isPending: false,
            isSuccess: false,
        };

        await renderHook();

        expect(currentResult?.fromToken).toEqual(genericToken);
        expect(currentResult?.fromTokenKind).toBe('unknown');
        expect(currentResult?.areTokenKindsResolved).toBe(false);
        expect(testStore.get(fromTokenKindAtom)).toBe('unknown');
    });

    it('stabilizes a successful empty RWA lookup as crypto', async () => {
        mocks.rwaIdentity = {
            data: null,
            isError: false,
            isPending: false,
            isSuccess: true,
        };

        await renderHook();

        expect(currentResult?.fromToken).toEqual(genericToken);
        expect(currentResult?.fromTokenKind).toBe('crypto');
        expect(currentResult?.areTokenKindsResolved).toBe(true);
        expect(testStore.get(fromTokenKindAtom)).toBe('crypto');
    });
});
