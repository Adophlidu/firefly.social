/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createStore, Provider } from 'jotai';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SelectTokenPage } from '#/routes/swap.select-token.js';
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
    goBack: vi.fn(),
    useSwapTokens: vi.fn(),
    search: { side: 'pay', from: 'swap' } as Record<string, unknown>,
    solanaToken: {
        address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        symbol: 'USDC',
        name: 'Solana USD Coin',
        decimals: 6,
        chainId: 101,
        balance: '5',
        usdValue: 5,
    },
    ethereumToken: {
        address: '0xcrypto-1',
        symbol: 'ETH',
        name: 'Ether',
        decimals: 18,
        chainId: 1,
        balance: '1',
        usdValue: 100,
    },
    bnbToken: {
        address: '0xcrypto-56',
        symbol: 'BNB',
        name: 'BNB',
        decimals: 18,
        chainId: 56,
        balance: '1',
        usdValue: 100,
    },
    bnbStock: {
        address: '0xstock',
        symbol: 'STOCK',
        name: 'Stock',
        decimals: 18,
        chainId: 56,
        isStockToken: true,
    },
}));

vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: string) => value }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock('@tanstack/react-router', () => ({
    createFileRoute: () => (options: unknown) => options,
    useLocation: () => ({ pathname: '/swap/select-token', search: {} }),
    useNavigate: () => vi.fn(),
    useSearch: () => mocks.search,
}));
vi.mock('#/components/ChainIcon.js', () => ({ ChainIcon: () => null }));
vi.mock('#/components/NavigationBar.js', () => ({ NavigationBar: () => null, NavigationBarRight: () => null }));
vi.mock('#/components/NoResultsFallback.js', () => ({ NoResultsFallback: () => null }));
vi.mock('#/components/SwapUI/TokenSelector/index.js', () => ({
    NetworkFilterBar: () => null,
    resolveStockSelectorBlockingError: () => null,
    StockTokenItem: () => null,
    StockTokenSections: () => null,
    TokenCategory: { Crypto: 'crypto', TokenizedStock: 'tokenized-stock' },
    TokenCategoryTabs: () => null,
}));
vi.mock('#/components/TokenIcon.js', () => ({ TokenIcon: () => null }));
vi.mock('#/hooks/bet/useTrendingTokensForWithdraw.js', () => ({
    useTrendingTokensForWithdraw: () => ({ data: undefined }),
}));
vi.mock('#/hooks/swap/useEffectiveSwapWalletAddress.js', () => ({
    useEffectiveSwapWalletAddress: () => null,
}));
vi.mock('#/hooks/swap/useGoBackAfterSelectToken.js', () => ({
    useGoBackAfterSelectToken: () => mocks.goBack,
}));
vi.mock('#/hooks/swap/useResolvedSwapTokens.js', () => ({
    useResolvedSwapTokens: () => ({ fromToken: mocks.bnbToken, toToken: mocks.bnbStock }),
}));
vi.mock('#/hooks/swap/useRwaTokens.js', () => ({
    normalizeRwaSearchKeyword: (value: string) => value.trim(),
    useRwaTokens: () => ({
        tokens: [],
        searchResults: [],
        sameStockTokens: [],
        ownedTokens: [],
        isLoading: false,
        isSearching: false,
        isLoadingSameStock: false,
        listError: null,
        searchError: null,
        sameStockError: null,
        balancesError: null,
        refetch: vi.fn(),
    }),
}));
vi.mock('#/hooks/swap/useSwapSupportedChains.js', () => ({
    useSwapSupportedChains: () => ({
        data: [
            { chainId: 1, chainName: 'Ethereum', isStockSwap: true },
            { chainId: 56, chainName: 'BNB Chain', isStockSwap: true },
            { chainId: 101, chainName: 'Solana' },
        ],
        isLoading: false,
    }),
}));
vi.mock('#/hooks/swap/useSwapTokens.js', () => ({
    useSearchTokens: () => ({ data: [], isLoading: false }),
    useSwapTokens: (options: unknown) => {
        mocks.useSwapTokens(options);
        return {
            myTokens: [mocks.ethereumToken, mocks.bnbToken, mocks.solanaToken],
            recentTokens: [],
            trendingTokens: [],
            isLoading: false,
        };
    },
}));
vi.mock('#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js', () => ({
    getPolymarketWithdrawSupportedTokensQueryOptions: () => ({}),
}));

let root: Root;
let container: HTMLDivElement;
let testStore: ReturnType<typeof createStore>;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    HTMLElement.prototype.scrollIntoView = vi.fn();
    i18n.load('en', {});
    i18n.activate('en');
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

async function renderPage() {
    await act(async () => {
        root.render(
            createElement(
                I18nProvider,
                { i18n },
                createElement(Provider, { store: testStore }, createElement(SelectTokenPage)),
            ),
        );
    });
}

function findTokenButton(name: string) {
    return [...container.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
        [...button.querySelectorAll('span')].some((span) => span.textContent === name),
    );
}

beforeEach(async () => {
    vi.clearAllMocks();
    mocks.search = { side: 'pay', from: 'swap' };
    testStore = createStore();
    testStore.set(fromAddressAtom, mocks.bnbToken.address);
    testStore.set(fromChainIdAtom, mocks.bnbToken.chainId);
    testStore.set(fromStockTokenAtom, null);
    testStore.set(fromTokenKindAtom, 'crypto');
    testStore.set(toAddressAtom, mocks.bnbStock.address);
    testStore.set(toChainIdAtom, mocks.bnbStock.chainId);
    testStore.set(toStockTokenAtom, mocks.bnbStock);
    testStore.set(toTokenKindAtom, 'stock');
    container = document.createElement('div');
    root = createRoot(container);
    await renderPage();
});

afterEach(() => {
    act(() => root.unmount());
});

describe('swap token selector network policy', () => {
    it('keeps other networks selectable when the opposite token is stock', async () => {
        const ethereumNetworkButton = container.querySelector<HTMLButtonElement>('button[data-chain-id="1"]');
        const bnbNetworkButton = container.querySelector<HTMLButtonElement>('button[data-chain-id="56"]');

        expect(ethereumNetworkButton).not.toBeNull();
        expect(bnbNetworkButton).not.toBeNull();

        await act(async () => ethereumNetworkButton!.click());

        expect(mocks.useSwapTokens).toHaveBeenLastCalledWith(expect.objectContaining({ chainId: 1 }));
        const ethereumTokenButton = [...container.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
            [...button.querySelectorAll('span')].some((span) => span.textContent === mocks.ethereumToken.name),
        );
        expect(ethereumTokenButton).toBeDefined();

        await act(async () => ethereumTokenButton!.click());

        expect(testStore.get(fromAddressAtom)).toBe(mocks.ethereumToken.address);
        expect(testStore.get(fromChainIdAtom)).toBe(1);
        expect(testStore.get(toChainIdAtom)).toBe(1);
        expect(testStore.get(toStockTokenAtom)).toBeNull();
        expect(testStore.get(toTokenKindAtom)).toBe('crypto');
        expect(mocks.goBack).toHaveBeenCalledOnce();
    });
});

describe('token selector for a Transfer into Cards', () => {
    it('lists no Solana chain or token and echoes the pair and the anchor back', async () => {
        expect(findTokenButton(mocks.solanaToken.name)).toBeDefined();

        mocks.search = {
            side: 'pay',
            from: 'transfer',
            account: 'tokens',
            transferFrom: 'tokens',
            transferTo: 'cards',
            anchor: 'cards',
            evmOnly: true,
        };
        await renderPage();

        expect(container.querySelector('button[data-chain-id="101"]')).toBeNull();
        expect(findTokenButton(mocks.solanaToken.name)).toBeUndefined();

        await act(async () => findTokenButton(mocks.ethereumToken.name)!.click());
        expect(mocks.goBack).toHaveBeenCalledWith({
            token: { address: mocks.ethereumToken.address, chainId: 1 },
            transferFrom: 'tokens',
            transferTo: 'cards',
            anchor: 'cards',
        });
    });
});
