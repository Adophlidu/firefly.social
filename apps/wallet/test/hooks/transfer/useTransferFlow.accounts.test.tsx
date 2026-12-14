/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SUPPORTED_SWAP_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import { HYPERLIQUID_CHAIN_ID, hyperliquidUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';
import { type TransferSearch, useTransferFlow } from '#/hooks/useTransferFlow.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

/**
 * Characterization of `useTransferFlow` per From account before the account-adapter refactor: the
 * from token, available balance, fee kind, minimum, amount mode, token picker, route availability
 * and the pair navigation, with the Perps flag variants.
 */

const ME = '0x00000000000000000000000000000000000000aa';
const PROXY = '0x00000000000000000000000000000000000000bb';
const ARB_USDC = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';
const BASE_USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const POLY_USDCE = '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174';
const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';
const SAFE = '0x00000000000000000000000000000000000000ff';
const POLY_USDC = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const POLY_DAI = '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063';
const ARB_DAI = '0xDA10009cBd5D07dd0CeCc6364758481a1E35DC3c';
const P_USD = '0xc011a7e12a19f7b1f670d46f03b03f3342e82dfb';
const ROUTER = '0x00000000000000000000000000000000000000cc';
const ETH = '0x0000000000000000000000000000000000000000';

function whitelistEntry(chainId: number, address: string, symbol: string) {
    return {
        chain_id: chainId,
        chain_name: `chain-${chainId}`,
        token_address: address,
        token_symbol: symbol,
        token_name: `${symbol} token`,
        min_checkout_usd: 1,
        token_icon: `${symbol}.png`,
        token_decimals: 6,
    };
}

const W_BASE = whitelistEntry(8453, BASE_USDC, 'USDC');
const W_ARB = whitelistEntry(42161, ARB_USDC, 'USDC');
const W_POLY = whitelistEntry(137, POLY_USDCE, 'USDC.e');

const mocks = vi.hoisted(() => ({
    flags: { perps: true, cards: false },
    cardsCash: '25.678' as string | null,
    navigate: vi.fn(),
    useTokenBalance: vi.fn(),
    useSwapTokenDetail: vi.fn(),
    useSwapSupportedChains: vi.fn(),
    usePerpsComputedAccountValue: vi.fn(),
    useTransferExecution: vi.fn(),
    getUserTokenBalancesMultiChain: vi.fn(),
    getCrossChainQuote: vi.fn(),
    getPolymarketWithdrawAmount: vi.fn(),
    perpsWithdrawQuote: vi.fn(),
    checkFreeGas: vi.fn(),
    whitelist: [] as unknown[],
    walletTokens: [] as unknown[],
    withdrawable: '0',
    perpsWithdrawable: '0',
    perpsBlocked: false,
    perAccount: { tokens: '100', predictions: '0', perps: '0', cards: '0' } as Record<string, string>,
}));

vi.mock('@dimensiondev/envs/wallet', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@dimensiondev/envs/wallet')>();
    const { STATUS } = await import('@dimensiondev/enums');
    const external = new Proxy(actual.envs.external, {
        get(target, key, receiver) {
            if (key === 'NEXT_PUBLIC_PERPS_FEATURES') return mocks.flags.perps ? STATUS.Enabled : STATUS.Disabled;
            return Reflect.get(target, key, receiver);
        },
    });
    return { ...actual, envs: { ...actual.envs, external } };
});
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => mocks.flags.cards }));
vi.mock('#/hooks/cards/useCardsPortfolioValue.js', () => ({
    useCardsPortfolioValue: () => ({ cash: mocks.cardsCash, isLoading: false }),
}));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({
    useRenaissAccount: () => ({ accountAddress: SAFE, isLoading: false }),
}));
vi.mock('#/queries/renaiss/getRenaissFundingQueryOptions.js', () => ({
    getRenaissFundingQueryOptions: () => ({
        queryKey: ['renaiss-funding-test'],
        queryFn: async () => ({ chainId: 56, token: { symbol: 'USDT', address: BSC_USDT, decimals: 18 } }),
    }),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@dimensiondev/perps-react', () => ({ usePerpsComputedAccountValue: mocks.usePerpsComputedAccountValue }));
vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => ({
        getUserTokenBalancesMultiChain: mocks.getUserTokenBalancesMultiChain,
        getCrossChainQuote: mocks.getCrossChainQuote,
    }),
}));
vi.mock('#/helpers/freeGas/checkFreeGasEligibility.js', () => ({
    checkFreeGasEligibility: mocks.checkFreeGas,
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getPolymarketWithdrawSupportedTokens: async () => mocks.whitelist,
        getPolymarketAccount: async () => ({ proxyAddress: PROXY }),
        getPolymarketWithdrawAmount: mocks.getPolymarketWithdrawAmount,
        perpsWithdrawQuote: mocks.perpsWithdrawQuote,
    }),
}));
vi.mock('#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js', () => ({
    getPolymarketWithdrawableAmountQueryOptions: (proxy?: string) => ({
        queryKey: ['withdrawable-test', proxy],
        queryFn: async () => mocks.withdrawable,
    }),
}));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({ perAccount: mocks.perAccount }),
}));
vi.mock('#/hooks/transfer/useTransferExecution.js', () => ({ useTransferExecution: mocks.useTransferExecution }));
vi.mock('#/hooks/swap/useSwapSupportedChains.js', () => ({
    useSwapSupportedChains: mocks.useSwapSupportedChains,
}));
vi.mock('#/hooks/swap/useSwapTokenDetail.js', () => ({ useSwapTokenDetail: mocks.useSwapTokenDetail }));
vi.mock('#/hooks/useTokenBalance.js', () => ({ useTokenBalance: mocks.useTokenBalance }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: ME, solanaAddress: null, isPrivyReady: true, isLoading: false }),
}));
vi.mock('#/hooks/useGeoblock.js', () => ({ useIsPerpsBlocked: () => ({ isBlocked: mocks.perpsBlocked }) }));
const SYMBOLS: Record<string, string> = {
    [ARB_USDC.toLowerCase()]: 'USDC',
    [BASE_USDC.toLowerCase()]: 'USDC',
    [ETH]: 'ETH',
};

let result: ReturnType<typeof useTransferFlow>;
let root: Root;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ search }: { search: TransferSearch }) {
    result = useTransferFlow(search);
    return null;
}

async function settle() {
    for (let i = 0; i < 5; i += 1) {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    }
}

async function render(search: TransferSearch) {
    await act(async () => {
        root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(Harness, { search })));
    });
    await settle();
}

async function type(amount: string) {
    act(() => result.setAmount(amount));
    await settle();
}

function lastExecutionContext() {
    return mocks.useTransferExecution.mock.calls.at(-1)?.[0] as Record<string, unknown>;
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.loadAndActivate({ locale: 'en', messages: {} });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(document.createElement('div'));
    window.localStorage.clear();
    mocks.flags.perps = true;
    mocks.flags.cards = false;
    mocks.cardsCash = '25.678';
    mocks.whitelist = [W_BASE, W_ARB, W_POLY];
    mocks.walletTokens = [
        { address: ETH, chainId: 1, symbol: 'ETH', balance: '0.2', price: 2500 },
        { address: BASE_USDC, chainId: 8453, symbol: 'USDC', balance: '40', price: 1 },
        { address: ARB_USDC, chainId: 42161, symbol: 'USDC', balance: '10', price: 1 },
    ];
    mocks.withdrawable = '7.5';
    mocks.perpsWithdrawable = '20.5';
    mocks.perpsBlocked = false;
    mocks.perAccount = { tokens: '100', predictions: '0', perps: '0', cards: '0' };
    mocks.getUserTokenBalancesMultiChain.mockImplementation(
        async () => new Map([[ME.toLowerCase(), mocks.walletTokens]]),
    );
    mocks.getCrossChainQuote.mockResolvedValue(null);
    mocks.getPolymarketWithdrawAmount.mockResolvedValue({ amount: 5, amount_usd: 5, fee: 0.3 });
    mocks.perpsWithdrawQuote.mockResolvedValue({ fees: { relayer: { amountUsd: '0.12' } } });
    mocks.checkFreeGas.mockResolvedValue(false);
    mocks.useTransferExecution.mockImplementation(() => ({ execute: vi.fn(), isPending: false }));
    mocks.usePerpsComputedAccountValue.mockImplementation(() => ({
        withdrawable: mocks.perpsWithdrawable,
        isQueryPending: false,
    }));
    mocks.useSwapSupportedChains.mockImplementation(() => ({
        data: [
            { chainId: 1, chainName: 'Ethereum' },
            { chainId: 56, chainName: 'BNB Smart Chain' },
            { chainId: 137, chainName: 'Polygon' },
            { chainId: 8453, chainName: 'Base' },
            { chainId: 42161, chainName: 'Arbitrum' },
            { chainId: 10, chainName: 'Optimism' },
            { chainId: 101, chainName: 'Solana' },
        ],
        isLoading: false,
    }));
    mocks.useSwapTokenDetail.mockImplementation(({ address, chainId }: { address?: string; chainId?: number }) => ({
        data: address
            ? {
                  address,
                  chainId,
                  symbol: SYMBOLS[address.toLowerCase()] ?? 'TKN',
                  name: 'Detail name',
                  logoURI: 'detail.png',
                  decimals: 6,
                  price: 1,
              }
            : undefined,
        isLoading: false,
    }));
    mocks.useTokenBalance.mockImplementation(({ address }: { address?: string }) => ({
        data: address ? { balance: '12.349', price: 2 } : null,
        isLoading: false,
    }));
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
});

describe('useTransferFlow — From Tokens', () => {
    it('Tokens → Predictions: highest-USD stablecoin across chains, token-amount mode, no fee, $3 minimum', async () => {
        await render({ from: 'tokens', to: 'predictions' });

        expect(mocks.getUserTokenBalancesMultiChain).toHaveBeenCalledWith([ME], [1, 56, 137, 8453, 42161, 10, 101]);
        expect(mocks.useTokenBalance).toHaveBeenLastCalledWith(
            expect.objectContaining({ walletAddress: ME, address: BASE_USDC, chainId: 8453 }),
        );
        expect(result.fromToken).toMatchObject({
            key: BASE_USDC,
            symbol: 'USDC',
            chainId: 8453,
            logoUrl: 'detail.png',
        });
        expect(result.fromToken?.swapToken).toMatchObject({ address: BASE_USDC, balance: '12.349', price: 2 });
        expect(result.fromToken?.polymarketTarget).toBeUndefined();
        // balance × price, not cut to cents; the caption reads the swap token (token units).
        expect(result.availableUsd).toBeCloseTo(24.698);
        expect(result.fee).toBe('loading');
        expect(result.minUsd).toBe(3);
        expect(result.minUsd).toBe(resolveTransferMinUsd({ from: 'tokens', to: 'predictions' }));
        expect(result.isTokenAmountMode).toBe(true);
        expect(result.isPending).toBe(false);
        expect(lastExecutionContext()).toMatchObject({
            pair: { from: 'tokens', to: 'predictions' },
            fromToken: expect.objectContaining({ address: BASE_USDC }),
            polymarketTarget: null,
            proxyAddress: PROXY,
        });
    });

    it('token-amount mode sizes the USD amount by the token price', async () => {
        await render({ from: 'tokens', to: 'predictions' });

        await type('10');
        expect(result.amountUsd).toBe(20);
        expect(result.validation).toBeNull();
        await type('1');
        expect(result.validation).toBe('below-minimum');
        await type('13');
        expect(result.validation).toBe('insufficient-balance');
    });

    it('Tokens → Perps prefers Arbitrum and has the $5 minimum', async () => {
        await render({ from: 'tokens', to: 'perps' });

        expect(mocks.useTokenBalance).toHaveBeenLastCalledWith(
            expect.objectContaining({ address: ARB_USDC, chainId: 42161 }),
        );
        expect(result.fromToken).toMatchObject({ key: ARB_USDC, chainId: 42161 });
        expect(result.minUsd).toBe(5);
        expect(result.fee).toBe('loading');
        expect(result.isTokenAmountMode).toBe(true);
    });

    describe('what the To account receives', () => {
        const swapQuote = (minReceived: string) => ({
            toAmount: '5.5',
            minReceived,
            toToken: { symbol: 'USDC' },
        });

        it('passes exactly 5 USDC on a direct Perps deposit while USDC trades below $1', async () => {
            mocks.useTokenBalance.mockImplementation(({ address }: { address?: string }) => ({
                data: address ? { balance: '7.0537', price: 0.9996 } : null,
                isLoading: false,
            }));
            await render({ from: 'tokens', to: 'perps' });

            await type('5');

            expect(result.amountUsd).toBeLessThan(5);
            expect(result.receive).toEqual({ amount: '5', symbol: 'USDC' });
            expect(result.validation).toBeNull();
            expect(mocks.getCrossChainQuote).not.toHaveBeenCalled();
        });

        it('blocks under 5 USDC on a direct Perps deposit while USDC trades above $1', async () => {
            mocks.useTokenBalance.mockImplementation(({ address }: { address?: string }) => ({
                data: address ? { balance: '7', price: 1.002 } : null,
                isLoading: false,
            }));
            await render({ from: 'tokens', to: 'perps' });

            await type('4.998');

            expect(result.amountUsd).toBeGreaterThan(5);
            expect(result.receive).toEqual({ amount: '4.998', symbol: 'USDC' });
            expect(result.validation).toBe('below-minimum');
        });

        it('holds a swap route to the minimum the quote guarantees', async () => {
            mocks.getCrossChainQuote.mockResolvedValue(swapQuote('2.9'));
            await render({ from: 'tokens', to: 'predictions' });

            // price 2: $20 of value, but the quote only guarantees 2.9 on arrival.
            await type('10');

            expect(result.amountUsd).toBe(20);
            expect(result.receive).toEqual({ amount: '2.9', symbol: 'USDC' });
            expect(result.validation).toBe('below-minimum');
        });

        it('passes a swap route once the guaranteed minimum clears the floor', async () => {
            mocks.getCrossChainQuote.mockResolvedValue(swapQuote('3'));
            await render({ from: 'tokens', to: 'predictions' });

            await type('10');

            expect(result.validation).toBeNull();
        });

        it('blocks the submit while the quote is in flight', async () => {
            mocks.getCrossChainQuote.mockImplementation(() => new Promise(() => {}));
            await render({ from: 'tokens', to: 'predictions' });

            await type('10');

            expect(result.receive).toBe('loading');
            expect(result.isPending).toBe(true);
        });

        it('falls back to the USD value when the quote fails', async () => {
            mocks.getCrossChainQuote.mockResolvedValue(null);
            await render({ from: 'tokens', to: 'predictions' });

            await type('10');

            expect(result.receive).toBeNull();
            expect(result.isPending).toBe(false);
            expect(result.validation).toBeNull();
            await type('1');
            expect(result.validation).toBe('below-minimum');
        });

        it('has no receive estimate on a non-hub leg', async () => {
            await render({ from: 'perps', to: 'tokens' });

            await type('2');

            expect(result.receive).toBeUndefined();
            expect(result.validation).toBeNull();
        });

        it('hands execution the amount as typed', async () => {
            await render({ from: 'tokens', to: 'perps' });

            await type('5');

            expect(lastExecutionContext()).toMatchObject({ amount: '5' });
        });
    });

    it('shows no execution fee when the free-gas check passes (FW-8229)', async () => {
        mocks.checkFreeGas.mockResolvedValue(true);
        await render({ from: 'tokens', to: 'perps' });

        expect(mocks.checkFreeGas).toHaveBeenCalledWith({
            chainId: 42161,
            txType: FreeGasTxType.TokenTransfer,
            to: ARB_USDC,
        });
        expect(result.fee).toBe('free');
    });

    it('does not claim free gas for a swap route', async () => {
        mocks.checkFreeGas.mockResolvedValue(true);
        await render({ from: 'tokens', to: 'predictions' });

        expect(result.fromToken).toMatchObject({ key: BASE_USDC, chainId: 8453 });
        expect(mocks.checkFreeGas).not.toHaveBeenCalled();
        expect(result.fee).toBe('loading');
    });

    it('quotes the swap route once an amount is typed and drops the gas when the router is sponsored', async () => {
        mocks.getCrossChainQuote.mockResolvedValue({ gasUsd: 0.4, platformFeeUsd: 0.1, tx: { to: ROUTER } });
        mocks.checkFreeGas.mockResolvedValue(true);
        await render({ from: 'tokens', to: 'predictions' });

        await type('10');

        expect(mocks.getCrossChainQuote).toHaveBeenCalledWith(
            expect.objectContaining({
                fromTokenAddress: BASE_USDC,
                toTokenAddress: P_USD,
                amount: '10',
                fromChainId: 8453,
                toChainId: 137,
                slippage: '1',
                userWalletAddress: ME,
                recipientWalletAddress: PROXY,
            }),
        );
        expect(mocks.checkFreeGas).toHaveBeenCalledWith({
            chainId: 8453,
            txType: FreeGasTxType.PolymarketDeposit,
            to: ROUTER,
        });
        expect(result.fee).toEqual({ usd: 0.1 });
    });

    it('adds the gas to the swap fee when the router is not sponsored', async () => {
        mocks.getCrossChainQuote.mockResolvedValue({ gasUsd: 0.4, platformFeeUsd: 0.1, tx: { to: ROUTER } });
        mocks.checkFreeGas.mockResolvedValue(false);
        await render({ from: 'tokens', to: 'predictions' });

        await type('10');

        expect(result.fee).toEqual({ usd: 0.5 });
    });

    it('shows no execution fee when a sponsored swap quotes zero fees', async () => {
        mocks.getCrossChainQuote.mockResolvedValue({ gasUsd: 0, platformFeeUsd: 0, tx: { to: ROUTER } });
        mocks.checkFreeGas.mockResolvedValue(true);
        await render({ from: 'tokens', to: 'predictions' });

        await type('10');

        expect(result.fee).toBe('free');
    });

    it('quotes a Tokens → Perps swap to USDC on Hyperliquid for a non-USDC token', async () => {
        mocks.walletTokens.push({ address: ARB_DAI, chainId: 42161, symbol: 'DAI', balance: '50', price: 1 });
        mocks.getCrossChainQuote.mockResolvedValue({ gasUsd: 0.2, tx: { to: ROUTER } });
        await render({ from: 'tokens', to: 'perps' });

        await type('5');

        expect(mocks.getCrossChainQuote).toHaveBeenCalledWith(
            expect.objectContaining({
                fromTokenAddress: ARB_DAI,
                toTokenAddress: hyperliquidUsdcTokenFallback.address,
                toChainId: HYPERLIQUID_CHAIN_ID,
                recipientWalletAddress: ME,
            }),
        );
        // useDepositToHyperliquid submits the router tx as a token transfer, not a Polymarket deposit.
        expect(mocks.checkFreeGas).toHaveBeenCalledWith({
            chainId: 42161,
            txType: FreeGasTxType.TokenTransfer,
            to: ROUTER,
        });
        expect(result.fee).toEqual({ usd: 0.2 });
    });

    it('does not claim free gas for the native token', async () => {
        await render({ from: 'tokens', to: 'predictions', address: ETH, chainId: 1 });

        expect(mocks.checkFreeGas).not.toHaveBeenCalled();
        expect(result.fee).toBe('loading');
    });

    it('a token picked in the selector wins over the default and skips the balance scan', async () => {
        await render({ from: 'tokens', to: 'predictions', address: ETH, chainId: 1 });

        expect(mocks.getUserTokenBalancesMultiChain).not.toHaveBeenCalled();
        expect(result.fromToken).toMatchObject({ key: ETH, symbol: 'ETH', chainId: 1 });
    });

    it('with no To yet: the default token still resolves, no minimum, destination required', async () => {
        await render({ from: 'tokens' });

        expect(result.pair).toEqual({ from: 'tokens', to: null });
        expect(result.fromToken).toMatchObject({ key: BASE_USDC });
        expect(result.minUsd).toBe(0);
        expect(result.isTokenAmountMode).toBe(true);
        await type('5');
        expect(result.validation).toBe('destination-required');
    });

    it('opens the token picker, echoing the pair', async () => {
        await render({ from: 'tokens', to: 'predictions' });
        act(() => result.pickFromToken());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/swap/select-token',
            search: {
                side: 'pay',
                from: 'transfer',
                account: 'tokens',
                transferFrom: 'tokens',
                transferTo: 'predictions',
            },
            replace: true,
        });

        mocks.navigate.mockClear();
        await render({ from: 'tokens' });
        act(() => result.pickFromToken());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/swap/select-token',
            search: { side: 'pay', from: 'transfer', account: 'tokens', transferFrom: 'tokens' },
            replace: true,
        });
    });

    it('Tokens → Perps is unavailable while Perps is geoblocked', async () => {
        mocks.perpsBlocked = true;
        await render({ from: 'tokens', to: 'perps' });

        await type('5');
        expect(result.validation).toBe('route-unavailable');
    });

    it('scans supported chains such as BNB Chain and skips stock or zero-balance tokens', async () => {
        const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';
        const STOCK_TOKEN = '0x00000000000000000000000000000000000000dd';
        const ZERO_USDC = '0x00000000000000000000000000000000000000ee';
        mocks.walletTokens = [
            { address: STOCK_TOKEN, chainId: 1, symbol: 'USDT', balance: '9999', price: 1, isStockToken: true },
            { address: ZERO_USDC, chainId: 1, symbol: 'USDC', balance: '0', price: 1 },
            { address: BSC_USDT, chainId: 56, symbol: 'USDT', balance: '339.63', price: 1 },
            { address: BASE_USDC, chainId: 8453, symbol: 'USDC', balance: '40', price: 1 },
        ];

        await render({ from: 'tokens', to: 'predictions' });

        expect(result.fromToken).toMatchObject({ key: BSC_USDT, chainId: 56 });
    });

    it('falls back to the supported EVM + Solana chain list when the chains query is empty', async () => {
        mocks.useSwapSupportedChains.mockImplementation(() => ({ data: [], isLoading: false }));

        await render({ from: 'tokens', to: 'predictions' });

        expect(mocks.getUserTokenBalancesMultiChain).toHaveBeenCalledWith([ME], [...SUPPORTED_SWAP_EVM_CHAIN_IDS, 101]);
    });

    it('falls back to balanceData when token-detail-batch returns null for a picked owned token', async () => {
        const OWNED_TOKEN = '0x55d398326f99059fF775485246999027B3197955';
        mocks.useSwapTokenDetail.mockImplementation(() => ({ data: null, isLoading: false }));
        mocks.useTokenBalance.mockImplementation(() => ({
            data: {
                address: OWNED_TOKEN,
                chainId: 56,
                symbol: 'USDT',
                name: 'Tether USD',
                decimals: 18,
                logoURI: 'usdt.png',
                balance: '339.63',
                price: 1,
            },
            isLoading: false,
        }));

        await render({ from: 'tokens', to: 'perps', address: OWNED_TOKEN, chainId: 56 });

        expect(result.fromToken).toMatchObject({
            key: OWNED_TOKEN,
            symbol: 'USDT',
            chainId: 56,
            logoUrl: 'usdt.png',
        });
        expect(result.fromToken?.swapToken).toMatchObject({
            address: OWNED_TOKEN,
            balance: '339.63',
            decimals: 18,
        });
    });
});

describe('useTransferFlow — From Predictions', () => {
    it('Predictions → Tokens: the Polygon whitelist entry, USD mode, withdrawable balance, $3 minimum', async () => {
        await render({ from: 'predictions', to: 'tokens' });

        expect(result.fromToken).toEqual({
            key: `137-${POLY_USDCE}`,
            chainId: 137,
            symbol: 'USDC.e',
            name: 'USDC.e token',
            logoUrl: 'USDC.e.png',
            polymarketTarget: {
                id: POLY_USDCE,
                chainId: 137,
                symbol: 'USDC.e',
                name: 'USDC.e token',
                logoUrl: 'USDC.e.png',
                decimals: 6,
            },
        });
        expect(result.availableUsd).toBe(7.5);
        expect(result.fee).toBe('loading');
        expect(result.minUsd).toBe(3);
        expect(result.isTokenAmountMode).toBe(false);
        expect(mocks.useTokenBalance).toHaveBeenLastCalledWith(
            expect.objectContaining({ walletAddress: undefined, address: undefined, chainId: undefined }),
        );
    });

    it('the chosen whitelist entry is the polymarketTarget of the withdraw and of its fee preview', async () => {
        await render({ from: 'predictions', to: 'tokens' });
        await type('5');

        expect(result.fromToken?.polymarketTarget).toMatchObject({ id: POLY_USDCE, chainId: 137 });
        expect(lastExecutionContext()).toMatchObject({
            polymarketTarget: { id: POLY_USDCE, chainId: 137 },
            fromToken: null,
            proxyAddress: PROXY,
        });
        expect(mocks.getPolymarketWithdrawAmount).toHaveBeenCalledWith('5000000', POLY_USDCE, 137);
        expect(result.fee).toEqual({ usd: 0.3 });
        expect(result.validation).toBeNull();
    });

    it('a picked whitelist entry is the polymarketTarget', async () => {
        await render({ from: 'predictions', to: 'tokens', address: BASE_USDC.toLowerCase(), chainId: 8453 });
        await type('5');

        expect(lastExecutionContext()).toMatchObject({ polymarketTarget: { id: BASE_USDC, chainId: 8453 } });
        expect(mocks.getPolymarketWithdrawAmount).toHaveBeenCalledWith('5000000', BASE_USDC, 8453);
    });

    it('a token picked in the selector is used when whitelisted', async () => {
        await render({ from: 'predictions', to: 'tokens', address: BASE_USDC.toLowerCase(), chainId: 8453 });
        expect(result.fromToken).toMatchObject({ key: `8453-${BASE_USDC}`, chainId: 8453 });

        await render({ from: 'predictions', to: 'tokens', address: ETH, chainId: 1 });
        expect(result.fromToken).toMatchObject({ chainId: 137 });
    });

    it('defaults to Polygon USDC, not to the first Polygon entry of the symbol-sorted whitelist', async () => {
        mocks.whitelist = [
            whitelistEntry(137, POLY_DAI, 'DAI'),
            W_POLY,
            whitelistEntry(137, POLY_USDC, 'USDC'),
            W_BASE,
        ];
        await render({ from: 'predictions', to: 'tokens' });

        expect(result.fromToken).toMatchObject({ key: `137-${POLY_USDC}`, chainId: 137, symbol: 'USDC' });
    });

    it('falls back to the first whitelist entry without a Polygon one', async () => {
        mocks.whitelist = [W_BASE, W_ARB];
        await render({ from: 'predictions', to: 'tokens' });
        expect(result.fromToken).toMatchObject({ chainId: 8453 });
    });

    it('Predictions → Perps withdraws straight to Perps USDC on Hypercore, with a $2 floor on what leaves', async () => {
        // The whitelist has no Hypercore entry: the direct leg names its own target.
        mocks.whitelist = [W_BASE, W_POLY];
        mocks.getPolymarketWithdrawAmount.mockResolvedValue({ amount: 4.9, amount_usd: 4.9, fee: 0.1 });
        await render({ from: 'predictions', to: 'perps' });

        expect(result.fromToken).toMatchObject({ symbol: 'pUSD', chainId: 137 });
        expect(result.fromToken?.polymarketTarget).toMatchObject({
            id: '0x00000000000000000000000000000000',
            chainId: 1337,
        });
        expect(result.canPickFromToken).toBe(false);
        expect(result.minUsd).toBe(2);

        await type('5');
        expect(mocks.getPolymarketWithdrawAmount).toHaveBeenCalledWith(
            '5000000',
            '0x00000000000000000000000000000000',
            1337,
        );
        expect(result.fee).toEqual({ usd: 0.1 });
        expect(result.receive).toEqual({ amount: '4.9', symbol: 'USDC' });
        expect(result.validation).toBeNull();

        // The floor is held against the amount sent, not what arrives after the fee.
        mocks.getPolymarketWithdrawAmount.mockResolvedValue({ amount: 1.9, amount_usd: 1.9, fee: 0.1 });
        await type('2');
        expect(result.receive).toEqual({ amount: '1.9', symbol: 'USDC' });
        expect(result.validation).toBeNull();
        await type('1.99');
        expect(result.validation).toBe('below-minimum');
    });

    it('Predictions → Perps is unavailable while Perps is geoblocked', async () => {
        mocks.perpsBlocked = true;
        await render({ from: 'predictions', to: 'perps' });
        await type('5');
        expect(result.validation).toBe('route-unavailable');
    });

    it('Predictions → Tokens opens the withdraw-whitelist picker, echoing the pair', async () => {
        await render({ from: 'predictions', to: 'tokens' });
        expect(result.canPickFromToken).toBe(true);

        act(() => result.pickFromToken());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/swap/select-token',
            search: {
                side: 'pay',
                from: 'transfer',
                account: 'predictions',
                transferFrom: 'predictions',
                transferTo: 'tokens',
            },
            replace: true,
        });
    });

    it('Predictions → Perps has no token picker: the leg is locked to Arbitrum USDC', async () => {
        await render({ from: 'predictions', to: 'perps' });
        expect(result.canPickFromToken).toBe(false);

        act(() => result.pickFromToken());
        expect(mocks.navigate).not.toHaveBeenCalled();
    });
});

describe('useTransferFlow — From Perps', () => {
    it('Perps → Tokens: fixed Arbitrum USDC, withdrawable balance, quoted fee, $1 sent after the $1 gas', async () => {
        await render({ from: 'perps', to: 'tokens' });

        expect(result.fromToken).toEqual({
            key: 'perps-usdc',
            symbol: 'USDC',
            name: 'USD Coin',
            logoUrl: 'https://sdk-cdn.fun.xyz/images/usdc.svg',
            chainId: 42161,
        });
        expect(mocks.usePerpsComputedAccountValue).toHaveBeenLastCalledWith(ME);
        expect(result.availableUsd).toBe(20.5);
        expect(result.minUsd).toBe(2);
        expect(result.isTokenAmountMode).toBe(false);
        // No amount, no quote.
        expect(result.fee).toBe('loading');
        expect(mocks.perpsWithdrawQuote).not.toHaveBeenCalled();
    });

    it('quotes the withdraw to Arbitrum USDC once an amount is typed, less the transfer gas', async () => {
        await render({ from: 'perps', to: 'tokens' });
        await type('5');

        expect(mocks.perpsWithdrawQuote).toHaveBeenCalledWith({
            destinationChainId: '42161',
            destinationCurrency: ARB_USDC,
            // 5 leaves the account, 4 is sent: Hyperliquid USDC raw units (8 decimals).
            amount: '400000000',
            slippage: undefined,
            originChainId: '1337',
        });
        expect(result.fee).toEqual({ usd: 0.12 });
        expect(result.validation).toBeNull();
    });

    it('a zero-fee quote shows free', async () => {
        mocks.perpsWithdrawQuote.mockResolvedValue({ fees: { gas: { amountUsd: '0' }, relayer: { amountUsd: '0' } } });
        await render({ from: 'perps', to: 'tokens' });
        await type('5');
        expect(result.fee).toBe('free');
    });

    it('Perps → Predictions quotes a withdraw into the Predictions wallet, with a $2 floor', async () => {
        mocks.perpsWithdrawQuote.mockResolvedValue({
            fees: { relayer: { amountUsd: '0.12' } },
            details: {
                currencyOut: {
                    currency: { symbol: 'pUSD', decimals: 6 },
                    amountFormatted: '4.88',
                    minimumAmount: '4870000',
                },
            },
        });
        await render({ from: 'perps', to: 'predictions' });

        // The $2 direct floor is on what is sent, after the $1 transfer gas.
        expect(result.minUsd).toBe(3);
        expect(result.fromToken).toMatchObject({ key: 'perps-usdc' });
        await type('5');
        expect(mocks.perpsWithdrawQuote).toHaveBeenCalledWith(
            expect.objectContaining({
                destinationChainId: '137',
                destinationCurrency: '0xc011a7e12a19f7b1f670d46f03b03f3342e82dfb',
                destination: 'polymarket',
            }),
        );
        expect(result.fee).toEqual({ usd: 0.12 });
        expect(result.receive).toEqual({ amount: '4.87', symbol: 'pUSD' });
        expect(result.validation).toBeNull();
        await type('2.5');
        expect(result.validation).toBe('below-minimum');
    });

    it('Perps → Tokens quotes the Arbitrum USDC withdraw and estimates the amount less the gas', async () => {
        await render({ from: 'perps', to: 'tokens' });
        await type('5');

        expect(mocks.perpsWithdrawQuote).toHaveBeenCalledWith(
            expect.not.objectContaining({ destination: expect.anything() }),
        );
        expect(result.receive).toBeUndefined();
        expect(result.receiveUsd).toBe(4);
    });

    it('Max spends the whole Perps balance, the gas coming out of it', async () => {
        await render({ from: 'perps', to: 'tokens' });
        expect(result.reserveUsd).toBe(0);
        await type('20.5');
        expect(result.validation).toBeNull();
        await type('20.51');
        expect(result.validation).toBe('insufficient-balance');
        // 1.5 leaves 0.5 after the gas, under the $1 floor.
        await type('1.5');
        expect(result.validation).toBe('below-minimum');
    });

    it('is unavailable while Perps is geoblocked', async () => {
        mocks.perpsBlocked = true;
        await render({ from: 'perps', to: 'tokens' });
        await type('5');
        expect(result.validation).toBe('route-unavailable');
    });
});

describe('useTransferFlow — From Cards (FW-8222)', () => {
    beforeEach(() => {
        mocks.flags.cards = true;
    });

    it('Cards → Tokens: the Renaiss USDT, USD mode, the cash cut to cents, free fee, $1 minimum', async () => {
        await render({ from: 'cards', to: 'tokens' });

        expect(result.fromToken).toEqual({
            key: `cards-56-${BSC_USDT}`,
            symbol: 'TKN',
            name: 'Detail name',
            logoUrl: 'detail.png',
            chainId: 56,
        });
        expect(result.availableUsd).toBe(25.67);
        expect(result.fee).toBe('free');
        expect(result.minUsd).toBe(1);
        expect(result.isTokenAmountMode).toBe(false);
        expect(result.canPickFromToken).toBe(false);
        // D-cards-composites: Predictions and Perps pair with Cards through Tokens.
        expect(result.toCandidates).toEqual(['tokens', 'predictions', 'perps']);
        await type('25.68');
        expect(result.validation).toBe('insufficient-balance');
    });

    it('Perps → Cards previews what leg B deposits: the withdraw quote minimum in BSC USDT, not the typed USD', async () => {
        mocks.perpsWithdrawQuote.mockResolvedValue({
            fees: { gas: { amountUsd: '0.1' } },
            details: { currencyOut: { minimumAmount: '1890000000000000000', currency: { decimals: 18 } } },
        });
        await render({ from: 'perps', to: 'cards' });
        await type('2');

        expect(result.fee).toEqual({ usd: 0.1 });
        expect(result.receive).toEqual({ amount: '1.89', symbol: 'USDT' });
    });

    it('Perps → Tokens keeps the typed USD as the receive (no composite)', async () => {
        await render({ from: 'perps', to: 'tokens' });
        await type('5');
        expect(result.receive).toBeUndefined();
    });

    it('the To caption of Cards is its cash; other accounts leave it to the portfolio value', async () => {
        await render({ from: 'tokens', to: 'cards' });
        expect(result.toBalanceUsd).toBe(25.67);

        await render({ from: 'cards', to: 'tokens' });
        expect(result.toBalanceUsd).toBeUndefined();
    });

    // D-tokens-to-cards-token (2026-10-09): replaces the locked Renaiss USDT typed in USD.
    it('Tokens → Cards: EVM tokens only, BSC preferred, token-amount mode, picker, balance × price', async () => {
        mocks.walletTokens = [
            ...mocks.walletTokens,
            { address: BSC_USDT, chainId: 56, symbol: 'USDT', balance: '3', price: 1 },
        ];
        await render({ from: 'tokens', to: 'cards' });

        // The supported chains without Solana; BSC is already one of them.
        expect(mocks.getUserTokenBalancesMultiChain).toHaveBeenCalledWith([ME], [1, 56, 137, 8453, 42161, 10]);
        expect(mocks.useTokenBalance).toHaveBeenLastCalledWith(
            expect.objectContaining({ walletAddress: ME, address: BSC_USDT, chainId: 56 }),
        );
        expect(result.fromToken).toMatchObject({ key: BSC_USDT, chainId: 56 });
        expect(result.availableUsd).toBeCloseTo(24.698);
        expect(result.isTokenAmountMode).toBe(true);
        expect(result.canPickFromToken).toBe(true);
        expect(result.fee).toBe('loading');
        expect(result.minUsd).toBe(1);
        expect(lastExecutionContext()).toMatchObject({
            pair: { from: 'tokens', to: 'cards' },
            fromToken: expect.objectContaining({ address: BSC_USDT, chainId: 56 }),
        });
    });

    it('Tokens → Cards without BSC holdings falls back to the highest-USD stablecoin', async () => {
        await render({ from: 'tokens', to: 'cards' });

        expect(result.fromToken).toMatchObject({ key: BASE_USDC, chainId: 8453 });
    });

    it('Tokens → Cards spends a token picked in the selector', async () => {
        await render({ from: 'tokens', to: 'cards', address: ETH, chainId: 1 });

        expect(mocks.getUserTokenBalancesMultiChain).not.toHaveBeenCalled();
        expect(result.fromToken).toMatchObject({ key: ETH, symbol: 'ETH', chainId: 1 });
        await type('5');
        expect(result.amountUsd).toBe(10);
        expect(result.validation).toBeNull();
        expect(lastExecutionContext()).toMatchObject({
            amount: '5',
            fromToken: expect.objectContaining({ address: ETH, chainId: 1 }),
        });
    });

    it('setTo carries the Tokens pick out of Tokens → Cards', async () => {
        await render({ from: 'tokens', to: 'cards', address: ETH, chainId: 1 });
        act(() => result.setTo('predictions'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'predictions', address: ETH, chainId: 1 },
            replace: true,
        });
    });

    it('with no To: the Cards token, the $1 minimum, Tokens, Predictions and Perps on the To side', async () => {
        await render({ from: 'cards' });

        expect(result.pair).toEqual({ from: 'cards', to: null });
        expect(result.fromToken).toMatchObject({ chainId: 56 });
        expect(result.minUsd).toBe(1);
        expect(result.toCandidates).toEqual(['tokens', 'predictions', 'perps']);
    });

    it.each([
        [{ from: 'tokens', to: 'predictions' }, ['tokens', 'perps', 'cards'], ['predictions', 'perps', 'cards']],
        [{ from: 'tokens' }, ['tokens', 'predictions', 'perps', 'cards'], ['predictions', 'perps', 'cards']],
        [{ from: 'predictions', to: 'tokens' }, ['predictions', 'perps', 'cards'], ['tokens', 'perps', 'cards']],
        [{ from: 'perps', to: 'predictions' }, ['tokens', 'perps', 'cards'], ['tokens', 'predictions', 'cards']],
        [{ from: 'cards', to: 'tokens' }, ['predictions', 'perps', 'cards'], ['tokens', 'predictions', 'perps']],
    ] as Array<[TransferSearch, string[], string[]]>)(
        'unanchored %j: from %j, to %j',
        async (search, fromCandidates, toCandidates) => {
            await render(search);
            expect(result.anchor).toBeUndefined();
            expect(result.fromCandidates).toEqual(fromCandidates);
            expect(result.toCandidates).toEqual(toCandidates);
        },
    );

    it('anchored on Cards: its peers and Cards on both sides, whatever the pair', async () => {
        const all = ['tokens', 'predictions', 'perps', 'cards'];
        await render({ from: 'tokens', to: 'cards', anchor: 'cards' });
        expect(result.fromCandidates).toEqual(all);
        expect(result.toCandidates).toEqual(all);

        await render({ from: 'tokens', anchor: 'cards' });
        expect(result.fromCandidates).toEqual(all);
        expect(result.toCandidates).toEqual(all);
    });
});

describe('useTransferFlow — Cards flag off', () => {
    it('drops Cards from the candidates', async () => {
        await render({ from: 'tokens', to: 'predictions' });

        expect(result.fromCandidates).toEqual(['tokens', 'perps']);
        expect(result.toCandidates).toEqual(['predictions', 'perps']);
    });

    it('a Cards From falls back to the home default and drops To', async () => {
        await render({ from: 'cards', to: 'tokens' });

        expect(result.pair).toEqual({ from: 'tokens', to: null });
        expect(result.fromToken).toMatchObject({ key: BASE_USDC });
    });

    it('a Cards To is dropped', async () => {
        await render({ from: 'tokens', to: 'cards' });

        expect(result.pair).toEqual({ from: 'tokens', to: null });
        expect(result.canPickFromToken).toBe(true);
    });

    it('drops the Cards anchor', async () => {
        await render({ from: 'tokens', anchor: 'cards' });

        expect(result.anchor).toBeUndefined();
        expect(result.fromCandidates).toEqual(['tokens', 'predictions', 'perps']);
    });

    it('the home default ignores the Cards value', async () => {
        mocks.perAccount = { tokens: '1', predictions: '2', perps: '0', cards: '500' };
        await render({});
        expect(result.pair).toEqual({ from: 'predictions', to: null });
    });
});

describe('useTransferFlow — Perps flag off', () => {
    beforeEach(() => {
        mocks.flags.perps = false;
    });

    it('reports the flag off', async () => {
        await render({ from: 'tokens', to: 'predictions' });

        expect(result.perpsEnabled).toBe(false);
    });

    it('treats a Perps side in the URL as missing', async () => {
        // From falls back to the home default (Tokens); To then equals From and is dropped.
        await render({ from: 'perps', to: 'tokens' });
        expect(result.pair).toEqual({ from: 'tokens', to: null });

        await render({ from: 'tokens', to: 'perps' });
        expect(result.pair).toEqual({ from: 'tokens', to: null });

        await render({ from: 'predictions', to: 'perps' });
        expect(result.pair).toEqual({ from: 'predictions', to: null });
    });

    it('the home default never picks Perps', async () => {
        mocks.perAccount = { tokens: '1', predictions: '2', perps: '500' };
        await render({});
        expect(result.pair).toEqual({ from: 'predictions', to: null });
    });
});

describe('useTransferFlow — pair navigation', () => {
    it('the home default is the highest-USD account with no To', async () => {
        await render({});
        expect(result.pair).toEqual({ from: 'tokens', to: null });

        mocks.perAccount = { tokens: '1', predictions: '2', perps: '500' };
        await render({});
        expect(result.pair).toEqual({ from: 'perps', to: null });
    });

    it('drops a To equal to From', async () => {
        await render({ from: 'perps', to: 'perps' });
        expect(result.pair).toEqual({ from: 'perps', to: null });
    });

    it('setFrom resets To and the amount; picking the same From does nothing', async () => {
        await render({ from: 'tokens', to: 'predictions' });
        await type('5');

        act(() => result.setFrom('tokens'));
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.amount).toBe('5');

        act(() => result.setFrom('perps'));
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/transfer', search: { from: 'perps' }, replace: true });
        expect(result.amount).toBe('');
    });

    it('setTo carries the resolved Tokens pick (FW-8230)', async () => {
        await render({ from: 'tokens', to: 'predictions' });
        act(() => result.setTo('perps'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'perps', address: BASE_USDC, chainId: 8453 },
            replace: true,
        });

        mocks.navigate.mockClear();
        await render({ from: 'tokens', to: 'predictions', address: ETH, chainId: 1 });
        act(() => result.setTo('perps'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'perps', address: ETH, chainId: 1 },
            replace: true,
        });
    });

    it('setTo carries nothing out of the whitelisted accounts', async () => {
        await render({ from: 'predictions', to: 'tokens', address: BASE_USDC, chainId: 8453 });
        act(() => result.setTo('perps'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'predictions', to: 'perps' },
            replace: true,
        });

        mocks.navigate.mockClear();
        await render({ from: 'perps', to: 'tokens' });
        act(() => result.setTo('predictions'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'perps', to: 'predictions' },
            replace: true,
        });
    });

    it('swapDirection flips a full pair and ignores an unset To', async () => {
        await render({ from: 'tokens' });
        act(() => result.swapDirection());
        expect(mocks.navigate).not.toHaveBeenCalled();

        await render({ from: 'tokens', to: 'perps', address: ETH, chainId: 1 });
        act(() => result.swapDirection());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'perps', to: 'tokens' },
            replace: true,
        });
    });

    it('is pending while the From balance resolves', async () => {
        mocks.usePerpsComputedAccountValue.mockImplementation(() => ({
            withdrawable: undefined,
            isQueryPending: true,
        }));
        await render({ from: 'perps', to: 'tokens' });
        expect(result.isPending).toBe(true);

        await render({ from: 'tokens', to: 'perps' });
        expect(result.isPending).toBe(false);
    });
});
