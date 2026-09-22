/// @vitest-environment jsdom

import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { InsufficientFundsError, parseEther } from 'viem';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCheckGasForDeposit } from '#/hooks/bet/useCheckGasForDeposit.js';
import { useCheckGasForPerpsArbUsdcDeposit } from '#/hooks/perps/useCheckGasForPerpsArbUsdcDeposit.js';
import type { SwapQuote, SwapToken } from '#/providers/swap/types.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

const mocks = vi.hoisted(() => ({
    estimateGas: vi.fn(),
    estimateContractGas: vi.fn(),
    getGasPrice: vi.fn(),
    getBalance: vi.fn(),
    checkFreeGasEligibility: vi.fn(),
}));

vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => mocks,
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: '0x1111111111111111111111111111111111111111' }),
}));
vi.mock('#/hooks/useTokenBalance.js', () => ({
    useTokenBalance: () => ({ data: null, isLoading: false }),
}));
vi.mock('#/helpers/freeGas/checkFreeGasEligibility.js', () => ({
    checkFreeGasEligibility: mocks.checkFreeGasEligibility,
}));

const usdc: SwapToken = {
    chainId: 10,
    address: '0x0b2c639c533813f4aa9d7837caf62653d097ff85',
    name: 'USD Coin',
    symbol: 'USDC',
    decimals: 6,
};
const dai: SwapToken = {
    ...usdc,
    address: '0xda10009cbd5d07dd0cecc66161fc93d7c9000da1',
    symbol: 'DAI',
    name: 'Dai',
    decimals: 18,
};
const quote: SwapQuote = {
    fromToken: usdc,
    toToken: usdc,
    fromAmount: '15',
    toAmount: '14',
    rate: 1,
    tx: { to: '0x2222222222222222222222222222222222222222', data: '0x1234', value: '0' },
};

let currentResult: ReturnType<typeof useCheckGasForDeposit> | undefined;
let root: Root;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function SwapHarness(props: Partial<Parameters<typeof useCheckGasForDeposit>[0]>) {
    currentResult = useCheckGasForDeposit({
        depositToken: usdc,
        amount: '15',
        quote,
        freeGasTxType: FreeGasTxType.TokenTransfer,
        ...props,
    });
    return null;
}

function TransferHarness() {
    currentResult = useCheckGasForPerpsArbUsdcDeposit({
        amount: '15',
        walletAddress: '0x1111111111111111111111111111111111111111',
    });
    return null;
}

async function renderHarness(view = createElement(SwapHarness)) {
    await act(async () => {
        root.render(createElement(QueryClientProvider, { client: queryClient }, view));
    });
}

async function expectResult(isInsufficientGas: boolean, isLoading = false) {
    await vi.waitFor(async () => {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
        expect(currentResult).toEqual({ isInsufficientGas, isLoading });
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    notifyManager.setNotifyFunction((callback) => {
        act(callback);
    });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
    notifyManager.setNotifyFunction((callback) => callback());
});

beforeEach(() => {
    vi.resetAllMocks();
    mocks.estimateGas.mockResolvedValue(100n);
    mocks.estimateContractGas.mockResolvedValue(100n);
    mocks.getGasPrice.mockResolvedValue(2n);
    mocks.getBalance.mockResolvedValue(0n);
    mocks.checkFreeGasEligibility.mockResolvedValue(false);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    root = createRoot(document.createElement('div'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    currentResult = undefined;
    vi.restoreAllMocks();
});

describe('swap deposit gas checks', () => {
    it('blocks zero ETH even when the asset list has no native token entry', async () => {
        await renderHarness();
        await expectResult(true);
        expect(mocks.getBalance).toHaveBeenCalledWith({ address: '0x1111111111111111111111111111111111111111' });
        expect(mocks.checkFreeGasEligibility).toHaveBeenCalledWith({
            chainId: 10,
            txType: FreeGasTxType.TokenTransfer,
            to: quote.tx!.to,
        });
    });

    it.each(['estimateGas', 'getGasPrice', 'getBalance'] as const)(
        'waits for %s before allowing a deposit',
        async (method) => {
            const pending = Promise.withResolvers<bigint>();
            mocks[method].mockReturnValue(pending.promise);
            await renderHarness();
            await expectResult(false, true);
            expect(mocks.checkFreeGasEligibility).not.toHaveBeenCalled();
            await act(async () => pending.resolve(method === 'getBalance' ? 0n : 100n));
            await expectResult(true);
        },
    );

    it.each(['estimateGas', 'getGasPrice', 'getBalance'] as const)(
        'allows an attempt when %s fails',
        async (method) => {
            mocks[method].mockRejectedValue(new Error('RPC unavailable'));
            await renderHarness();
            await expectResult(false);
            expect(mocks.checkFreeGasEligibility).not.toHaveBeenCalled();
        },
    );

    it('allows enough ETH without checking sponsorship', async () => {
        mocks.getBalance.mockResolvedValue(240n);
        await renderHarness();
        await expectResult(false);
        expect(mocks.checkFreeGasEligibility).not.toHaveBeenCalled();
    });

    it('allows an attempt when the RPC cannot estimate gas due to a balance shortfall', async () => {
        mocks.estimateGas.mockRejectedValue(new InsufficientFundsError());
        await renderHarness();
        await expectResult(false);
        expect(mocks.checkFreeGasEligibility).not.toHaveBeenCalled();
    });

    it('includes native transaction value in the required balance', async () => {
        mocks.getBalance.mockResolvedValue(240n);
        await renderHarness(createElement(SwapHarness, { quote: { ...quote, tx: { ...quote.tx!, value: '1' } } }));
        await expectResult(true);
    });

    it('reserves gas for the current native amount while the quote still reflects the previous input', async () => {
        mocks.getBalance.mockResolvedValue(parseEther('1'));
        const props = {
            depositToken: { ...usdc, address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', decimals: 18 },
            quote: { ...quote, tx: { ...quote.tx!, value: parseEther('0.5').toString() } },
        };
        await renderHarness(createElement(SwapHarness, { ...props, amount: '0.5' }));
        await expectResult(false);
        await renderHarness(createElement(SwapHarness, { ...props, amount: '1' }));
        await expectResult(true);
    });

    it('waits for sponsorship and then allows a sponsored deposit with zero ETH', async () => {
        const pending = Promise.withResolvers<boolean>();
        mocks.checkFreeGasEligibility.mockReturnValue(pending.promise);
        await renderHarness();
        await expectResult(false, true);
        await vi.waitFor(() => expect(mocks.checkFreeGasEligibility).toHaveBeenCalledOnce());
        await act(async () => pending.resolve(true));
        await expectResult(false);
    });

    it('allows an attempt if the sponsorship check fails', async () => {
        mocks.checkFreeGasEligibility.mockRejectedValue(new Error('Service unavailable'));
        await renderHarness();
        await expectResult(false);
    });

    it('does not reuse a sponsored USDC result for unsupported DAI on the same route', async () => {
        mocks.checkFreeGasEligibility.mockResolvedValue(true);
        await renderHarness();
        await expectResult(false);
        await renderHarness(createElement(SwapHarness, { depositToken: dai }));
        await expectResult(true);
        expect(mocks.checkFreeGasEligibility).toHaveBeenCalledOnce();
    });

    it('keeps Polymarket sponsorship separate from Perps sponsorship', async () => {
        mocks.checkFreeGasEligibility.mockImplementation(({ txType }) => txType === FreeGasTxType.PolymarketDeposit);
        await renderHarness(createElement(SwapHarness, { freeGasTxType: undefined }));
        await expectResult(false);
        await renderHarness();
        await expectResult(true);
        expect(mocks.checkFreeGasEligibility).toHaveBeenCalledTimes(2);
    });

    it('allows an attempt after a refresh fails instead of retaining a stale insufficient state', async () => {
        await renderHarness();
        await expectResult(true);
        mocks.getGasPrice.mockRejectedValue(new Error('RPC unavailable'));
        await act(async () => {
            await queryClient.invalidateQueries({ queryKey: ['deposit-gas'] });
        });
        await expectResult(false);
    });
});

describe('direct Arbitrum USDC deposit gas checks', () => {
    it('blocks a known shortfall when sponsorship is unavailable', async () => {
        await renderHarness(createElement(TransferHarness));
        await expectResult(true);
    });

    it('waits for estimation, then allows an attempt if estimation fails', async () => {
        const pending = Promise.withResolvers<bigint>();
        mocks.estimateContractGas.mockReturnValue(pending.promise);
        await renderHarness(createElement(TransferHarness));
        await expectResult(false, true);
        await act(async () => pending.reject(new Error('Gas estimation failed')));
        await expectResult(false);
    });

    it('allows a sponsored transfer with zero ETH', async () => {
        mocks.checkFreeGasEligibility.mockResolvedValue(true);
        await renderHarness(createElement(TransferHarness));
        await expectResult(false);
    });

    it('does not block on stale balance data after an estimation refresh fails', async () => {
        await renderHarness(createElement(TransferHarness));
        await expectResult(true);
        mocks.estimateContractGas.mockRejectedValue(new Error('Gas estimation failed'));
        await act(async () => {
            await queryClient.invalidateQueries({ queryKey: ['perps-deposit-gas-fee'] });
        });
        await expectResult(false);
    });
});
