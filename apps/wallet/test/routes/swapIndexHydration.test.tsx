/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createStore, Provider } from 'jotai';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SwapPage } from '#/components/SwapUI/SwapPage.js';
import {
    copyTradeContextAtom,
    fromAddressAtom,
    fromAmountAtom,
    fromChainIdAtom,
    fromStockTokenAtom,
    fromTokenKindAtom,
    toAddressAtom,
    toChainIdAtom,
    toStockTokenAtom,
    toTokenKindAtom,
} from '#/store/swap/swapState.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    search: {} as Record<string, string>,
}));

vi.mock('@tanstack/react-router', () => ({
    createFileRoute: () => (options: unknown) => options,
    useNavigate: () => mocks.navigate,
    useSearch: () => mocks.search,
}));
vi.mock('#/components/SwapUI/SwapNavigationBar.js', () => ({ SwapNavigationBar: () => null }));
vi.mock('#/components/SwapUI/SwapPanel.js', () => ({ SwapPanel: () => null }));

const oldStockToken = {
    address: '0x5555555555555555555555555555555555555555',
    symbol: 'OLD',
    name: 'Old stock',
    decimals: 18,
    chainId: 56,
    isStockToken: true,
};
const nextFromAddress = '0x1111111111111111111111111111111111111111';
const nextToAddress = '0x2222222222222222222222222222222222222222';

let root: Root;
let testStore: ReturnType<typeof createStore>;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function renderPage() {
    await act(async () => {
        root.render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Provider, { store: testStore }, createElement(SwapPage)),
            ),
        );
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.clearAllMocks();
    mocks.search = {
        chain: '1',
        from: nextFromAddress,
        to: nextToAddress,
    };
    testStore = createStore();
    testStore.set(fromAmountAtom, '42');
    queryClient = new QueryClient();
    vi.spyOn(queryClient, 'invalidateQueries');
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
});

function expectHydratedCryptoPair() {
    expect(testStore.get(fromAddressAtom)).toBe(nextFromAddress);
    expect(testStore.get(fromChainIdAtom)).toBe(1);
    expect(testStore.get(fromStockTokenAtom)).toBeNull();
    expect(testStore.get(fromTokenKindAtom)).toBe('unknown');
    expect(testStore.get(toAddressAtom)).toBe(nextToAddress);
    expect(testStore.get(toChainIdAtom)).toBe(1);
    expect(testStore.get(toStockTokenAtom)).toBeNull();
    expect(testStore.get(toTokenKindAtom)).toBe('unknown');
    expect(testStore.get(fromAmountAtom)).toBe('');
    expect(mocks.navigate).toHaveBeenCalledWith({ to: '/swap', search: {}, replace: true });
}

describe('swap URL pair hydration', () => {
    it('atomically replaces an old receive stock when navigating to a crypto pair on another chain', async () => {
        testStore.set(fromAddressAtom, '0xcrypto-on-bnb');
        testStore.set(fromChainIdAtom, 56);
        testStore.set(fromStockTokenAtom, null);
        testStore.set(fromTokenKindAtom, 'crypto');
        testStore.set(toAddressAtom, oldStockToken.address);
        testStore.set(toChainIdAtom, 56);
        testStore.set(toStockTokenAtom, oldStockToken);
        testStore.set(toTokenKindAtom, 'stock');

        await renderPage();

        expectHydratedCryptoPair();
    });

    it('atomically replaces an old pay stock when navigating to a crypto pair on another chain', async () => {
        testStore.set(fromAddressAtom, oldStockToken.address);
        testStore.set(fromChainIdAtom, 56);
        testStore.set(fromStockTokenAtom, oldStockToken);
        testStore.set(fromTokenKindAtom, 'stock');
        testStore.set(toAddressAtom, '0xcrypto-on-bnb');
        testStore.set(toChainIdAtom, 56);
        testStore.set(toStockTokenAtom, null);
        testStore.set(toTokenKindAtom, 'crypto');

        await renderPage();

        expectHydratedCryptoPair();
    });

    it('does not clear an invalid pair URL or partially mutate the current pair', async () => {
        mocks.search = { chain: 'invalid', from: nextFromAddress, to: nextToAddress };
        testStore.set(fromAddressAtom, oldStockToken.address);
        testStore.set(fromChainIdAtom, 56);
        testStore.set(fromStockTokenAtom, oldStockToken);
        testStore.set(fromTokenKindAtom, 'stock');
        testStore.set(toAddressAtom, '0xcrypto-on-bnb');
        testStore.set(toChainIdAtom, 56);

        await renderPage();

        expect(testStore.get(fromAddressAtom)).toBe(oldStockToken.address);
        expect(testStore.get(fromStockTokenAtom)).toEqual(oldStockToken);
        expect(testStore.get(toAddressAtom)).toBe('0xcrypto-on-bnb');
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('hydrates the copy-trade context from the URL and clears the URL', async () => {
        mocks.search = { ...mocks.search, copyHash: '0xsource', copyOwner: '0xowner' };

        await renderPage();

        expectHydratedCryptoPair();
        expect(testStore.get(copyTradeContextAtom)).toEqual({ hash: '0xsource', owner: '0xowner' });
    });

    it('canonicalizes a wrapped-SOL pay address to the native sentinel on hydration', async () => {
        mocks.search = {
            chain: '501',
            from: 'So11111111111111111111111111111111111111112',
            to: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        };

        await renderPage();

        expect(testStore.get(fromAddressAtom)).toBe('11111111111111111111111111111111');
        expect(testStore.get(fromChainIdAtom)).toBe(501);
        expect(testStore.get(toAddressAtom)).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/swap', search: {}, replace: true });
    });

    it('invalidates swap balance queries when deep-link params are present', async () => {
        await renderPage();

        expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['swap-user-tokens'] });
        expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['multi-chain-token'] });
        expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['swap-panel-balances'] });
    });

    it('does not invalidate swap balance queries without deep-link params', async () => {
        mocks.search = {};

        await renderPage();

        expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
    });
});
