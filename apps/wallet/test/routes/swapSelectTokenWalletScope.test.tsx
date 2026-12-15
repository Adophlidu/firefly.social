/// @vitest-environment jsdom

import { SwapFromPage } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createStore, Provider } from 'jotai';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SelectTokenSearch, SwapToken } from '#/providers/swap/types.js';
import { SelectTokenPage } from '#/routes/swap.select-token.js';
import { fromChainIdAtom } from '#/store/swap/swapState.js';

const EXTERNAL_EVM = '0x9999999999999999999999999999999999999999';

const mocks = vi.hoisted(() => ({
    search: {} as Partial<SelectTokenSearch>,
    goBack: vi.fn(),
    useSwapTokens: vi.fn(),
    embeddedToken: {
        address: '0xc2132d05d31c914a87c6611c10748aeb04b58e8f',
        symbol: 'USDT',
        name: 'Tether USD',
        decimals: 6,
        chainId: 137,
        balance: '2.3989',
        usdValue: 2.4,
    } satisfies SwapToken,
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
vi.mock('#/hooks/swap/useEffectiveSwapWalletAddress.js', () => ({
    useEffectiveSwapWalletAddress: () => EXTERNAL_EVM,
}));
vi.mock('#/hooks/swap/useGoBackAfterSelectToken.js', () => ({
    useGoBackAfterSelectToken: () => mocks.goBack,
}));
vi.mock('#/hooks/swap/usePopularSwapTokens.js', () => ({
    usePopularSwapTokens: () => ({ data: [], isLoading: false }),
}));
vi.mock('#/hooks/swap/useResolvedSwapTokens.js', () => ({
    useResolvedSwapTokens: () => ({ fromToken: null, toToken: null }),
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
            { chainId: 1, chainName: 'Ethereum' },
            { chainId: 137, chainName: 'Polygon' },
        ],
        isLoading: false,
    }),
}));
vi.mock('#/hooks/swap/useSwapTokens.js', () => ({
    useSearchTokens: () => ({ data: [], isLoading: false }),
    useSwapTokens: (options: unknown) => {
        mocks.useSwapTokens(options);
        return {
            myTokens: [mocks.embeddedToken],
            recentTokens: [],
            trendingTokens: [],
            isLoading: false,
        };
    },
}));
vi.mock('#/hooks/swap/useTransferQuickPickTokens.js', () => ({
    useTransferQuickPickTokens: () => ({ uTokens: [], nativeTokens: [], isLoading: false }),
}));
vi.mock('#/components/Withdraw/WithdrawTokenPicker.js', () => ({
    WithdrawTokenPicker: ({ onSelect }: { onSelect: (token: { address: string; chainId: number }) => void }) =>
        createElement(
            'button',
            {
                type: 'button',
                'data-testid': 'withdraw-picker-pick',
                onClick: () => onSelect({ address: '0x5fc5', chainId: 4663 }),
            },
            'Pick withdraw token',
        ),
}));
vi.mock('#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js', () => ({
    getPolymarketWithdrawSupportedTokensQueryOptions: () => ({}),
}));

let root: Root;
let container: HTMLDivElement;
let testStore: ReturnType<typeof createStore>;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function renderPicker(search: Partial<SelectTokenSearch>) {
    mocks.search = search;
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

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    HTMLElement.prototype.scrollIntoView = vi.fn();
    i18n.load('en', {});
    i18n.activate('en');
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.clearAllMocks();
    testStore = createStore();
    testStore.set(fromChainIdAtom, 1);
    container = document.createElement('div');
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
});

describe('SelectTokenPage wallet scope', () => {
    it('scopes Transfer token selection to embedded wallets and returns the picked token with the pair', async () => {
        await renderPicker({
            side: 'pay',
            from: SwapFromPage.Transfer,
            account: 'tokens',
            transferFrom: 'tokens',
            transferTo: 'perps',
        });

        expect(mocks.useSwapTokens).toHaveBeenLastCalledWith(
            expect.objectContaining({
                walletScope: 'embedded',
                selectedWalletAddress: undefined,
                currentChainId: undefined,
            }),
        );

        const tokenButton = [...container.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
            [...button.querySelectorAll('span')].some((span) => span.textContent === mocks.embeddedToken.name),
        );
        expect(tokenButton).toBeDefined();

        await act(async () => tokenButton!.click());

        expect(mocks.goBack).toHaveBeenCalledWith({
            token: { address: mocks.embeddedToken.address, chainId: mocks.embeddedToken.chainId },
            transferFrom: 'tokens',
            transferTo: 'perps',
        });
    });

    it('scopes BetDeposit and PerpsDeposit token pickers to embedded wallets', async () => {
        await renderPicker({ side: 'pay', from: SwapFromPage.BetDeposit });
        expect(mocks.useSwapTokens).toHaveBeenLastCalledWith(
            expect.objectContaining({
                walletScope: 'embedded',
                selectedWalletAddress: undefined,
                currentChainId: undefined,
            }),
        );

        await renderPicker({ side: 'pay', from: SwapFromPage.PerpsDeposit });
        expect(mocks.useSwapTokens).toHaveBeenLastCalledWith(
            expect.objectContaining({
                walletScope: 'embedded',
                selectedWalletAddress: undefined,
                currentChainId: undefined,
            }),
        );
    });

    it('keeps Swap token selection on the swap wallet context', async () => {
        await renderPicker({ side: 'pay', from: SwapFromPage.Swap });

        expect(mocks.useSwapTokens).toHaveBeenLastCalledWith(
            expect.objectContaining({
                walletScope: 'swap',
                selectedWalletAddress: EXTERNAL_EVM,
                currentChainId: 1,
            }),
        );
    });

    it('delegates Predictions Transfer and BetWithdraw pickers to WithdrawTokenPicker without calling useSwapTokens', async () => {
        await renderPicker({
            side: 'pay',
            from: SwapFromPage.Transfer,
            account: 'predictions',
            transferFrom: 'predictions',
            transferTo: 'tokens',
        });

        expect(mocks.useSwapTokens).not.toHaveBeenCalled();
        const pickButton = container.querySelector<HTMLButtonElement>('[data-testid="withdraw-picker-pick"]');
        expect(pickButton).not.toBeNull();
        await act(async () => pickButton!.click());
        expect(mocks.goBack).toHaveBeenCalledWith({
            token: { address: '0x5fc5', chainId: 4663 },
            transferFrom: 'predictions',
            transferTo: 'tokens',
            anchor: undefined,
        });

        vi.clearAllMocks();
        await renderPicker({ side: 'receive', from: SwapFromPage.BetWithdraw });
        expect(mocks.useSwapTokens).not.toHaveBeenCalled();
        expect(container.querySelector('[data-testid="withdraw-picker-pick"]')).not.toBeNull();
    });
});
