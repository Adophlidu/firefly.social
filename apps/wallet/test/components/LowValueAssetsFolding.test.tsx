/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import type { TokenAsset } from '@dimensiondev/types/firefly';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { StocksTab } from '#/components/FireflyWallet/tabs/StocksTab.js';
import { TokensList } from '#/components/FireflyWallet/tabs/TokensList.js';
import type { SwapToken } from '#/providers/swap/types.js';

const mockUseStockTokens = vi.fn<() => { data: SwapToken[]; isLoading: boolean }>();
const mockUseMultiChainTokens = vi.fn<() => { data: { tokenAssets: TokenAsset[] } | undefined; isLoading: boolean }>();

vi.mock('#/components/FireflyWallet/tabs/useStockTokens.js', () => ({
    useStockTokens: () => mockUseStockTokens(),
}));

vi.mock('#/hooks/useMultiChainTokens.js', () => ({
    useMultiChainTokens: () => mockUseMultiChainTokens(),
}));

vi.mock('#/components/TokenIcon.js', () => ({
    TokenIcon: () => null,
}));

vi.mock('@dimensiondev/assets/wallet-empty.svg', () => ({
    default: () => null,
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { NAVIGATE: 'NAVIGATE' },
    iframeBridgeProvider: { request: vi.fn() },
}));

i18n.load('en', {});
i18n.activate('en');

function makeStock(symbol: string, name: string, balance: string, usdValue: number): SwapToken {
    return {
        address: `0x${symbol.toLowerCase()}`,
        symbol,
        name,
        decimals: 18,
        chainId: 42161,
        networkType: NetworkType.Ethereum,
        balance,
        usdValue,
        isStockToken: true,
    };
}

function makeCryptoAsset(symbol: string, name: string, balance: string, tokenPrice: string): TokenAsset {
    return {
        chainIndex: '1',
        tokenAddress: `0x${symbol.toLowerCase()}`,
        address: '0x0000000000000000000000000000000000000001',
        symbol,
        name,
        decimals: '18',
        balance,
        tokenPrice,
        tokenLogoUrl: '',
        isRiskToken: false,
    };
}

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    mockUseStockTokens.mockReset();
    mockUseMultiChainTokens.mockReset();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

function findToggleButton(label: string) {
    return Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(label));
}

describe('StocksTab low-value asset folding', () => {
    it('folds sub-$1 stocks by default even when no >= $1 stock exists, and expands/collapses on toggle', async () => {
        mockUseStockTokens.mockReturnValue({
            data: [makeStock('TSLA', 'Tesla • Robinhood Token', '0.00068419', 0.24)],
            isLoading: false,
        });

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <StocksTab />
                </I18nProvider>,
            );
        });

        expect(container.textContent).not.toContain('No data');
        expect(container.textContent).not.toContain('Tesla • Robinhood Token');

        const showButton = findToggleButton('Show low value assets');
        expect(showButton).toBeDefined();
        expect(showButton?.className).toContain('mt-0');

        await act(async () => {
            showButton?.click();
        });

        expect(container.textContent).toContain('Tesla • Robinhood Token');
        expect(container.textContent).toContain('$0.24');

        const hideButton = findToggleButton('Hide low value assets');
        expect(hideButton).toBeDefined();
        expect(hideButton?.className).toContain('mt-2');

        await act(async () => {
            hideButton?.click();
        });

        expect(container.textContent).not.toContain('Tesla • Robinhood Token');
        expect(findToggleButton('Show low value assets')).toBeDefined();
    });

    it('renders the empty state when there are no stock holdings', async () => {
        mockUseStockTokens.mockReturnValue({
            data: [],
            isLoading: false,
        });

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <StocksTab />
                </I18nProvider>,
            );
        });

        expect(container.textContent).toContain('No data');
        expect(findToggleButton('Show low value assets')).toBeUndefined();
    });

    it('shows >= $1 stocks directly and hides < $1 stocks behind the toggle', async () => {
        mockUseStockTokens.mockReturnValue({
            data: [
                makeStock('NVDA', 'NVIDIA', '0.5', 65),
                makeStock('TSLA', 'Tesla • Robinhood Token', '0.00068419', 0.24),
            ],
            isLoading: false,
        });

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <StocksTab />
                </I18nProvider>,
            );
        });

        expect(container.textContent).toContain('NVIDIA');
        expect(container.textContent).not.toContain('Tesla • Robinhood Token');

        const showButton = findToggleButton('Show low value assets');
        expect(showButton).toBeDefined();
        expect(showButton?.className).toContain('mt-2');
    });
});

describe('TokensList low-value asset folding', () => {
    it('shows the toggle instead of empty state when all crypto tokens are below $1', async () => {
        mockUseMultiChainTokens.mockReturnValue({
            data: { tokenAssets: [makeCryptoAsset('DUST', 'Dust Coin', '0.24', '1')] },
            isLoading: false,
        });

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <TokensList />
                </I18nProvider>,
            );
        });

        expect(container.textContent).not.toContain('No data');
        expect(container.textContent).not.toContain('Dust Coin');

        const showButton = findToggleButton('Show low value assets');
        expect(showButton).toBeDefined();
        expect(showButton?.className).toContain('mt-0');

        await act(async () => {
            showButton?.click();
        });

        expect(container.textContent).toContain('Dust Coin');
        expect(findToggleButton('Hide low value assets')?.className).toContain('mt-2');
    });

    it('renders the empty state when there are no crypto tokens', async () => {
        mockUseMultiChainTokens.mockReturnValue({
            data: { tokenAssets: [] },
            isLoading: false,
        });

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <TokensList />
                </I18nProvider>,
            );
        });

        expect(container.textContent).toContain('No data');
        expect(findToggleButton('Show low value assets')).toBeUndefined();
    });

    it('omits the toggle when every crypto token is at least $1', async () => {
        mockUseMultiChainTokens.mockReturnValue({
            data: { tokenAssets: [makeCryptoAsset('ETH', 'Ethereum', '1', '2500')] },
            isLoading: false,
        });

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <TokensList />
                </I18nProvider>,
            );
        });

        expect(container.textContent).toContain('Ethereum');
        expect(findToggleButton('Show low value assets')).toBeUndefined();
    });
});
