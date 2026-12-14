/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { type TransferSearch, useTransferFlow } from '#/hooks/useTransferFlow.js';

const SAFE = '0x00000000000000000000000000000000000000ff';
const ME = '0x00000000000000000000000000000000000000aa';
const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';
const POLYGON_USDC = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const SOL_USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const ARB_USDC = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    useTokenBalance: vi.fn(),
    useSwapTokenDetail: vi.fn(),
    getUserTokenBalancesMultiChain: vi.fn(),
    prepareRenaissDeposit: vi.fn(),
    prepareRenaissWithdraw: vi.fn(),
    checkFreeGasEligibility: vi.fn(),
    cash: null as unknown,
    safe: { accountAddress: null as string | null, canDeposit: false },
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@dimensiondev/perps-react', () => ({
    usePerpsComputedAccountValue: () => ({ withdrawable: '0', isQueryPending: false }),
}));
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => true }));
vi.mock('#/store/swapEndpoint.js', () => ({
    getSwapEndpoint: () => ({ getUserTokenBalancesMultiChain: mocks.getUserTokenBalancesMultiChain }),
}));
vi.mock('#/providers/renaiss/renaissApi.js', () => ({
    prepareRenaissDeposit: mocks.prepareRenaissDeposit,
    prepareRenaissWithdraw: mocks.prepareRenaissWithdraw,
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ checkFreeGasEligibility: mocks.checkFreeGasEligibility }),
}));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({ perAccount: { tokens: '100', predictions: '0', perps: '0', cards: '30' } }),
}));
vi.mock('#/hooks/transfer/useTransferExecution.js', () => ({
    useTransferExecution: () => ({ execute: vi.fn(), isPending: false }),
}));
vi.mock('#/hooks/swap/useSwapTokenDetail.js', () => ({ useSwapTokenDetail: mocks.useSwapTokenDetail }));
vi.mock('#/hooks/useTokenBalance.js', () => ({ useTokenBalance: mocks.useTokenBalance }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: ME, solanaAddress: null, isPrivyReady: true, isLoading: false }),
}));
vi.mock('#/hooks/useGeoblock.js', () => ({ useIsPerpsBlocked: () => ({ isBlocked: false }) }));
vi.mock('#/hooks/cards/useCardsPortfolioValue.js', () => ({
    useCardsPortfolioValue: () => ({ cash: mocks.cash, isLoading: false }),
}));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({
    useRenaissAccount: () => ({ ...mocks.safe, isLoading: false }),
}));
vi.mock('#/queries/renaiss/getRenaissFundingQueryOptions.js', () => ({
    getRenaissFundingQueryOptions: () => ({
        queryKey: ['renaiss-funding-test'],
        queryFn: async () => ({
            chainId: 56,
            token: { symbol: 'USDT', address: BSC_USDT, decimals: 18 },
            balances: { safeUsdt: '25678000000000000000' },
        }),
    }),
}));

let result: ReturnType<typeof useTransferFlow>;
let root: Root;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ search }: { search: TransferSearch }) {
    result = useTransferFlow(search);
    return null;
}

async function render(search: TransferSearch) {
    await act(async () => {
        root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(Harness, { search })));
    });
    // Let the funding query settle.
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
}

/** Lets the debounced quotes and their queries settle. */
async function settle() {
    for (let i = 0; i < 5; i += 1) {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    }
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
    mocks.cash = new BigNumber('25.678');
    mocks.safe = { accountAddress: SAFE, canDeposit: true };
    mocks.checkFreeGasEligibility.mockResolvedValue(false);
    mocks.getUserTokenBalancesMultiChain.mockImplementation(
        async () =>
            new Map([
                [
                    ME.toLowerCase(),
                    [
                        { address: POLYGON_USDC, chainId: 137, symbol: 'USDC', balance: '40', price: 1 },
                        { address: BSC_USDT, chainId: 56, symbol: 'USDT', balance: '5', price: 1 },
                    ],
                ],
            ]),
    );
    mocks.useSwapTokenDetail.mockImplementation(({ address, chainId }: { address?: string; chainId?: number }) => ({
        data: address
            ? { address, chainId, symbol: 'USDT', name: 'Tether USD', logoURI: 'usdt.png', decimals: 18, price: 1 }
            : undefined,
        isLoading: false,
    }));
    mocks.useTokenBalance.mockImplementation(({ address }: { address?: string }) => ({
        data: address ? { balance: '12.349', price: 1 } : null,
        isLoading: false,
    }));
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
});

describe('useTransferFlow — Cards → Tokens', () => {
    it('offers the Cards cash cut to cents, a free fee and the $1 minimum', async () => {
        await render({ from: 'cards', to: 'tokens' });

        expect(result.pair).toEqual({ from: 'cards', to: 'tokens' });
        expect(result.availableUsd).toBe(25.67);
        expect(result.fee).toBe('free');
        expect(result.minUsd).toBe(1);
        expect(result.isTokenAmountMode).toBe(false);
        expect(result.fromToken).toMatchObject({ symbol: 'USDT', chainId: 56, logoUrl: 'usdt.png' });
        expect(result.isPending).toBe(false);
    });

    it('validates the USD amount against the cash', async () => {
        await render({ from: 'cards', to: 'tokens' });

        act(() => result.setAmount('0.5'));
        expect(result.validation).toBe('below-minimum');
        act(() => result.setAmount('25.67'));
        expect(result.validation).toBeNull();
        act(() => result.setAmount('25.68'));
        expect(result.validation).toBe('insufficient-balance');
    });

    it('shows Insufficient Balance while the cash is unknown', async () => {
        mocks.cash = null;
        await render({ from: 'cards', to: 'tokens' });

        act(() => result.setAmount('5'));
        expect(result.availableUsd).toBeNull();
        expect(result.validation).toBe('insufficient-balance');
    });
});

// D-tokens-to-cards-token (2026-10-09): Tokens → Cards spends any EVM token of the Tokens account in
// its own units. This replaces the locked Renaiss USDT typed in USD on purpose.
describe('useTransferFlow — Tokens → Cards', () => {
    it('defaults to the BSC USDT of the Tokens account, in token-amount mode with the token picker', async () => {
        await render({ from: 'tokens', to: 'cards' });
        await settle();

        // Solana is left out of the scan; BSC, the Cards preference, is part of it.
        const [owners, chainIds] = mocks.getUserTokenBalancesMultiChain.mock.calls[0] as [string[], number[]];
        expect(owners).toEqual([ME]);
        expect(chainIds).toContain(56);
        expect(chainIds).not.toContain(101);
        expect(mocks.useTokenBalance).toHaveBeenLastCalledWith(
            expect.objectContaining({ walletAddress: ME, address: BSC_USDT, chainId: 56 }),
        );
        // balance × price, not cut to cents.
        expect(result.availableUsd).toBeCloseTo(12.349);
        expect(result.isTokenAmountMode).toBe(true);
        expect(result.canPickFromToken).toBe(true);
        expect(result.fee).toBe('loading');
        expect(result.minUsd).toBe(1);
    });

    it('uses a token picked in the selector', async () => {
        await render({ from: 'tokens', to: 'cards', address: POLYGON_USDC, chainId: 137 });

        expect(mocks.getUserTokenBalancesMultiChain).not.toHaveBeenCalled();
        expect(mocks.useTokenBalance).toHaveBeenLastCalledWith(
            expect.objectContaining({ address: POLYGON_USDC, chainId: 137 }),
        );
        expect(result.fromToken).toMatchObject({ key: POLYGON_USDC, chainId: 137 });
    });

    it('validates the token amount against the balance', async () => {
        await render({ from: 'tokens', to: 'cards' });
        await settle();

        act(() => result.setAmount('12.349'));
        expect(result.validation).toBeNull();
        act(() => result.setAmount('12.35'));
        expect(result.validation).toBe('insufficient-balance');
        act(() => result.setAmount('0.5'));
        expect(result.validation).toBe('below-minimum');
    });

    it('opens the EVM-only token picker, echoing the pair and the anchor', async () => {
        await render({ from: 'tokens', to: 'cards', anchor: 'cards' });
        await settle();

        act(() => result.pickFromToken());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/swap/select-token',
            search: {
                side: 'pay',
                from: 'transfer',
                account: 'tokens',
                transferFrom: 'tokens',
                transferTo: 'cards',
                anchor: 'cards',
                evmOnly: true,
            },
            replace: true,
        });
    });

    it('cannot run with a Solana token carried in from another pair', async () => {
        await render({ from: 'tokens', to: 'cards', address: SOL_USDC, chainId: 101 });

        act(() => result.setAmount('1'));
        expect(result.validation).toBe('route-unavailable');
    });

    it('previews the Renaiss USDT 1:1 without a quote', async () => {
        await render({ from: 'tokens', to: 'cards' });
        await settle();

        act(() => result.setAmount('5'));
        await settle();
        expect(result.receive).toEqual({ amount: '5', symbol: 'USDT' });
        expect(mocks.prepareRenaissDeposit).not.toHaveBeenCalled();
    });

    it('shows no execution fee when the Renaiss USDT transfer is sponsored', async () => {
        mocks.checkFreeGasEligibility.mockResolvedValue(true);
        await render({ from: 'tokens', to: 'cards' });
        await settle();

        expect(mocks.checkFreeGasEligibility).toHaveBeenCalledWith({
            chainId: 56,
            txType: 'token_transfer',
            tx: { to: BSC_USDT },
        });
        expect(result.fee).toBe('free');
    });

    it('keeps "-" when the Renaiss USDT transfer is not sponsored', async () => {
        await render({ from: 'tokens', to: 'cards' });
        await settle();

        expect(result.fee).toBe('loading');
    });

    it('prices another token by the spread of its deposit/prepare quote', async () => {
        mocks.prepareRenaissDeposit.mockResolvedValue({
            method: 'relay',
            quote: { toTokenAmount: '4900000000000000000', toToken: { tokenSymbol: 'USDT', decimal: 18 } },
            transaction: { to: '0xrelay', data: '0x' },
        });
        await render({ from: 'tokens', to: 'cards', address: POLYGON_USDC, chainId: 137 });

        act(() => result.setAmount('5'));
        await settle();
        expect(result.fee).toEqual({ usd: expect.closeTo(0.1, 6) });
        expect(result.minUsd).toBe(1);
    });

    it('previews another token by the minimum receive of its deposit/prepare quote', async () => {
        mocks.prepareRenaissDeposit.mockResolvedValue({
            method: 'relay',
            quote: {
                toTokenAmount: '4990000000000000000',
                minReceiveAmount: '4950000000000000000',
                toToken: { tokenSymbol: 'USDT', decimal: 18 },
            },
            transaction: { to: '0xrelay', data: '0x' },
        });
        await render({ from: 'tokens', to: 'cards', address: POLYGON_USDC, chainId: 137 });

        act(() => result.setAmount('5'));
        await settle();
        expect(mocks.prepareRenaissDeposit).toHaveBeenCalledWith({
            amount: '5000000000000000000',
            fromAddress: ME,
            tokenAddress: POLYGON_USDC,
            chainId: 137,
        });
        expect(result.receive).toEqual({ amount: '4.95', symbol: 'USDT' });
    });

    it('shows no preview and keeps submit enabled before the Safe exists', async () => {
        mocks.safe = { accountAddress: null, canDeposit: false };
        await render({ from: 'tokens', to: 'cards', address: POLYGON_USDC, chainId: 137 });

        act(() => result.setAmount('5'));
        await settle();
        expect(result.receive).toBeNull();
        expect(result.validation).toBeNull();
        expect(mocks.prepareRenaissDeposit).not.toHaveBeenCalled();
    });
});

// D-cards-composites: leg A of Cards → Predictions/Perps withdraws Arbitrum USDC through Relay.
describe('useTransferFlow — Cards → Predictions (composite) preview', () => {
    it('quotes withdraw/prepare: receive = the minimum, fee = amount − the estimate', async () => {
        mocks.prepareRenaissWithdraw.mockResolvedValue({
            method: 'relay_safe_exec',
            quote: {
                toTokenAmount: '9900000',
                minReceiveAmount: '9850000',
                toToken: { tokenSymbol: 'USDC', decimal: 6 },
            },
        });
        await render({ from: 'cards', to: 'predictions' });

        act(() => result.setAmount('10'));
        await settle();
        expect(mocks.prepareRenaissWithdraw).toHaveBeenCalledWith({
            amount: '10000000000000000000',
            toAddress: ME,
            tokenAddress: ARB_USDC,
            chainId: 42161,
        });
        expect(result.receive).toEqual({ amount: '9.85', symbol: 'USDC' });
        expect(result.fee).toEqual({ usd: expect.closeTo(0.1, 6) });
        // The $3 Predictions floor applies to what arrives, so leg A's $0.10 fee raises it (FW-8277).
        expect(result.minUsd).toBe(3.1);
    });

    it('keeps the free fee and the USD receive without a quote', async () => {
        mocks.prepareRenaissWithdraw.mockResolvedValue({ method: 'relay_safe_exec', quote: null });
        await render({ from: 'cards', to: 'predictions' });

        act(() => result.setAmount('10'));
        await settle();
        expect(result.fee).toBe('free');
        expect(result.receive).toBeUndefined();
    });

    it('never quotes a Cards → Tokens withdraw', async () => {
        await render({ from: 'cards', to: 'tokens' });

        act(() => result.setAmount('10'));
        await settle();
        expect(mocks.prepareRenaissWithdraw).not.toHaveBeenCalled();
        expect(result.fee).toBe('free');
    });
});

describe('useTransferFlow — pair rules and direction swap', () => {
    it('leaves To unset for a Cards ↔ Perps link while the Perps flag is off', async () => {
        await render({ from: 'cards', to: 'perps' });
        expect(result.pair).toEqual({ from: 'cards', to: null });
    });

    it('keeps a Cards ↔ Predictions link (D-cards-composites)', async () => {
        await render({ from: 'cards', to: 'predictions' });
        expect(result.pair).toEqual({ from: 'cards', to: 'predictions' });
        await render({ from: 'predictions', to: 'cards' });
        expect(result.pair).toEqual({ from: 'predictions', to: 'cards' });
    });

    it('swap direction from Cards→Tokens gives Tokens→Cards', async () => {
        await render({ from: 'cards', to: 'tokens' });

        act(() => result.swapDirection());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'cards' },
            replace: true,
        });
    });

    it('swap direction from Tokens→Cards gives Cards→Tokens', async () => {
        await render({ from: 'tokens', to: 'cards' });

        act(() => result.swapDirection());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'cards', to: 'tokens' },
            replace: true,
        });
    });

    it('resets To when From changes on an unanchored page (FW-8185)', async () => {
        await render({ from: 'cards', to: 'tokens' });

        act(() => result.setFrom('tokens'));
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/transfer', search: { from: 'tokens' }, replace: true });
        expect(result.anchor).toBeUndefined();
        expect(result.fromCandidates).toContain('predictions');
        // D-cards-composites: Predictions pairs with Cards through Tokens (Perps is off here).
        expect(result.toCandidates).toEqual(['tokens', 'predictions']);
    });
});

describe('useTransferFlow — anchored on Cards', () => {
    // D-cards-composites (deliberate change): the Cards peers now include Predictions (and Perps when on).
    it('offers the Cards peers and Cards on both sides', async () => {
        await render({ from: 'cards', to: 'tokens', anchor: 'cards' });

        expect(result.anchor).toBe('cards');
        expect(result.fromCandidates).toEqual(['tokens', 'predictions', 'cards']);
        expect(result.toCandidates).toEqual(['tokens', 'predictions', 'cards']);
    });

    it('moves Cards to To when From changes to Tokens', async () => {
        await render({ from: 'cards', to: 'tokens', anchor: 'cards' });

        act(() => result.setFrom('tokens'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'cards', anchor: 'cards' },
            replace: true,
        });
    });

    it('keeps From = Tokens and its resolved pick when To is set to Cards', async () => {
        await render({ from: 'tokens', anchor: 'cards' });
        await settle();

        act(() => result.setTo('cards'));
        // The Tokens pick is the user's now, so it is carried like on any Tokens pair (FW-8230).
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'cards', anchor: 'cards', address: POLYGON_USDC, chainId: 137 },
            replace: true,
        });
    });

    it('swaps the direction when To takes Cards from From', async () => {
        await render({ from: 'cards', to: 'tokens', anchor: 'cards' });

        act(() => result.setTo('cards'));
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'cards', anchor: 'cards' },
            replace: true,
        });
    });

    it('keeps the anchor through a direction swap', async () => {
        await render({ from: 'cards', to: 'tokens', anchor: 'cards' });

        act(() => result.swapDirection());
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'cards', anchor: 'cards' },
            replace: true,
        });
    });
});
