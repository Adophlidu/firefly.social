/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { useSendAccountTokens } from '#/hooks/useSendAccountTokens.js';

/**
 * The Predictions/Perps send lists the withdraw whitelist directly — the EOA's
 * holdings say nothing about those accounts' sendable balance (the old list
 * intersected them and hid rows).
 */

const WHITELIST = vi.hoisted(() => [
    {
        chain_id: 137,
        chain_name: 'Polygon',
        token_address: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
        token_symbol: 'USDC',
        token_name: 'USD Coin',
        min_checkout_usd: 3,
        token_icon: 'https://example.com/usdc.png',
        token_decimals: 6,
    },
    {
        chain_id: 101,
        chain_name: 'Solana',
        token_address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        token_symbol: 'USDC',
        token_name: 'USD Coin (Wormhole)',
        min_checkout_usd: 3,
        token_icon: 'https://example.com/usdc-sol.png',
        token_decimals: 6,
    },
]);

const HOLDINGS = vi.hoisted(() => ({
    tokenAssets: [
        {
            chainIndex: '137',
            tokenAddress: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
            symbol: 'USDC',
            name: 'USD Coin',
            tokenLogoUrl: '',
            tokenPrice: 1,
            balance: '12.5',
            decimals: '6',
        },
    ],
}));

vi.mock('#/hooks/useMultiChainTokens.js', () => ({
    useMultiChainTokens: () => ({ data: HOLDINGS, isLoading: false }),
}));
const getPolymarketWithdrawSupportedTokens = vi.hoisted(() => vi.fn());

const cards = vi.hoisted(() => ({
    network: 'mainnet' as 'mainnet' | 'testnet',
    funding: {
        chainId: 56,
        chainName: 'BNB Chain',
        token: { address: '0x55d398326f99059fF775485246999027B3197955', symbol: 'USDT', decimals: 18 },
    },
}));
vi.mock('#/constants/cards.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/constants/cards.js')>()),
    get RENAISS_NETWORK() {
        return cards.network;
    },
}));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => ({ accountAddress: '0xhosted' }) }));
vi.mock('#/providers/renaiss/renaissApi.js', () => ({ getRenaissFunding: vi.fn(async () => cards.funding) }));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ getPolymarketWithdrawSupportedTokens }),
}));

let result: ReturnType<typeof useSendAccountTokens>;
let root: Root;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ account }: { account?: PortfolioAccount }) {
    result = useSendAccountTokens(account);
    return null;
}

async function mount(account?: PortfolioAccount) {
    await act(async () => {
        root.render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Harness, account === undefined ? {} : { account }),
            ),
        );
    });
    // Let the whitelist query settle before reading the hook.
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    getPolymarketWithdrawSupportedTokens.mockReset().mockResolvedValue(WHITELIST);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

describe('useSendAccountTokens', () => {
    it('lists the withdraw whitelist directly for predictions, including unheld tokens', async () => {
        await mount('predictions');

        expect(result.data.map((token) => [token.chainId, token.symbol])).toEqual([
            [137, 'USDC'],
            [101, 'USDC'],
        ]);
        // The Solana row exists although the EOA holds nothing of it.
        expect(result.data[1]).toMatchObject({
            networkType: 'solana' as never,
            id: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
            decimals: 6,
        });
    });

    it('lists the same whitelist recommendations for perps', async () => {
        await mount('perps');

        expect(result.data).toHaveLength(2);
        expect(result.data.map((token) => token.chainId)).toEqual([137, 101]);
    });

    it('drops native tokens and chains leg B cannot transfer on', async () => {
        getPolymarketWithdrawSupportedTokens.mockResolvedValue([
            ...WHITELIST,
            { ...WHITELIST[0], token_address: '0x0000000000000000000000000000000000000000', token_symbol: 'POL' },
            { ...WHITELIST[0], chain_id: 8253038, chain_name: 'Bitcoin', token_address: 'btc', token_symbol: 'BTC' },
        ]);
        await mount('predictions');

        expect(result.data.map((token) => token.symbol)).toEqual(['USDC', 'USDC']);
    });

    it('lists nothing, not the holdings, when the whitelist fails to load', async () => {
        getPolymarketWithdrawSupportedTokens.mockRejectedValue(new Error('down'));
        await mount('perps');

        expect(result.data).toEqual([]);
    });

    it('lists the Cards USDT first, then the relay whitelist, native tokens included (FW-8222)', async () => {
        cards.network = 'mainnet';
        getPolymarketWithdrawSupportedTokens.mockResolvedValue([
            ...WHITELIST,
            { ...WHITELIST[0], token_address: '0x0000000000000000000000000000000000000000', token_symbol: 'POL' },
        ]);
        await mount('cards');

        expect(result.data.map((token) => [token.chainId, token.symbol])).toEqual([
            [56, 'USDT'],
            [137, 'USDC'],
            [101, 'USDC'],
            [137, 'POL'],
        ]);
        expect(result.data[0]).toMatchObject({ id: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 });
    });

    it('lists only the Cards USDT on testnet, where nothing relays', async () => {
        cards.network = 'testnet';
        await mount('cards');

        expect(result.data.map((token) => token.symbol)).toEqual(['USDT']);
        expect(getPolymarketWithdrawSupportedTokens).not.toHaveBeenCalled();
        cards.network = 'mainnet';
    });

    it('keeps listing the holdings for the tokens account', async () => {
        await mount('tokens');

        expect(result.data).toHaveLength(1);
        expect(result.data[0]).toMatchObject({ chainId: 137, id: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359' });
    });
});
