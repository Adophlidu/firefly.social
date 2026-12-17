/// @vitest-environment jsdom

import { RenaissAccountTimeoutError } from '@dimensiondev/renaiss/ensureRenaissAccount';
import { RenaissTransferStatus, type RenaissTransferStatusResponse } from '@dimensiondev/renaiss/types';
import { i18n } from '@lingui/core';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { UserRejectedRequestError } from 'viem';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { InsufficientGasError, TransactionStatusUncertainError } from '#/constants/error.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS, arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { RenaissTransferFailedError } from '#/helpers/cards/waitForRenaissTransferStatus.js';
import { enqueueErrorMessage, enqueueLoadingMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { isPinCodeSkipActive } from '#/helpers/pinCodeSkipScope.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import type { PolymarketWithdrawTarget } from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import { useTransferExecution } from '#/hooks/transfer/useTransferExecution.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { store } from '#/store/index.js';

const ME = '0x00000000000000000000000000000000000000aa';
const PROXY = '0x00000000000000000000000000000000000000bb';
const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';
const POLYGON_USDC: SwapToken = {
    address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
    chainId: 137,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    balance: '40',
    price: 1,
};

const mocks = vi.hoisted(() => {
    const mutation = () => ({ isPending: false, mutate: vi.fn(), mutateAsync: vi.fn() });
    return {
        navigate: vi.fn(),
        withdraw: vi.fn(),
        deposit: vi.fn(),
        withdrawOptions: [] as unknown[],
        depositOptions: [] as unknown[],
        addFunds: mutation(),
        depositToHyperliquid: mutation(),
        perpsWithdraw: mutation(),
        polymarketWithdraw: mutation(),
        fundOptions: { addFunds: [] as unknown[], depositToHyperliquid: [] as unknown[], polymarket: [] as unknown[] },
        perpsWithdrawQuote: vi.fn(),
        getPolymarketWithdrawAmount: vi.fn(),
        readTokenBalance: vi.fn(),
        clampAmountToDelivered: vi.fn(),
    };
});

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useQueryClient: () => ({}),
}));
vi.mock('#/hooks/swap/useNativeTokenGasReserve.js', () => ({
    useNativeTokenGasReserve: () => ({ gasReserve: null, isLoading: false }),
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({ invalidatePerpsQueries: vi.fn() }));
vi.mock('#/queries/polymarket/refetchPolymarketBalances.js', () => ({ refetchPolymarketBalances: vi.fn() }));
vi.mock('#/helpers/transfer/enqueueTransferProgress.js', () => ({ enqueueTransferProgress: vi.fn() }));
vi.mock('#/helpers/transfer/clampAmountToDelivered.js', () => ({
    readTokenBalance: mocks.readTokenBalance,
    clampAmountToDelivered: mocks.clampAmountToDelivered,
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));
vi.mock('#/hooks/bet/useAddFunds.js', () => ({
    useAddFunds: (options: unknown) => {
        mocks.fundOptions.addFunds.push(options);
        return mocks.addFunds;
    },
}));
vi.mock('#/hooks/perps/useDepositToHyperliquid.js', () => ({
    useDepositToHyperliquid: (options: unknown) => {
        mocks.fundOptions.depositToHyperliquid.push(options);
        return mocks.depositToHyperliquid;
    },
}));
vi.mock('#/hooks/perps/usePerpsWithdraw.js', () => ({ usePerpsWithdraw: () => mocks.perpsWithdraw }));
vi.mock('#/hooks/transfer/usePolymarketWithdrawToWallet.js', () => ({
    usePolymarketWithdrawToWallet: (options: unknown) => {
        mocks.fundOptions.polymarket.push(options);
        return mocks.polymarketWithdraw;
    },
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        perpsWithdrawQuote: mocks.perpsWithdrawQuote,
        getPolymarketWithdrawAmount: mocks.getPolymarketWithdrawAmount,
    }),
}));
vi.mock('#/hooks/cards/useCardsWithdraw.js', () => ({
    useCardsWithdraw: (options: unknown) => {
        mocks.withdrawOptions.push(options);
        return { isPending: false, mutateAsync: mocks.withdraw };
    },
}));
vi.mock('#/hooks/cards/useCardsDeposit.js', () => ({
    useCardsDeposit: (options: unknown) => {
        mocks.depositOptions.push(options);
        return { isPending: false, mutateAsync: mocks.deposit };
    },
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: ME, solanaAddress: null, isPrivyReady: true, isLoading: false }),
}));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));
vi.mock('#/store/transfer/transferSettings.js', () => ({ transferTokenAtom: vi.fn() }));

function status(value: RenaissTransferStatus): RenaissTransferStatusResponse {
    return {
        hash: '0xhash',
        status: value,
        method: 'onchain',
        chainId: 56,
        destinationChainId: 56,
        destinationHash: null,
        error: value === RenaissTransferStatus.Fail ? 'Safe not deployed' : null,
    };
}

/** The source text of a `<Trans>` toast message. */
function texts(fn: unknown): string[] {
    return vi.mocked(fn as (...args: unknown[]) => unknown).mock.calls.map((call) => {
        const props = (call[0] as { props?: { message?: string; id?: string } } | null)?.props;
        return props?.message ?? props?.id ?? String(call[0]);
    });
}

let execute: () => void;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

/** The whitelist entry the Predictions view locks a Predictions → Cards withdraw to. */
const BSC_USDT_TARGET: PolymarketWithdrawTarget = { id: BSC_USDT, chainId: 56, symbol: 'USDT', decimals: 18 };

function Harness({ pair, fromToken }: { pair: TransferPair; fromToken: SwapToken | null }) {
    execute = useTransferExecution({
        pair,
        amount: '12.5',
        fromToken,
        polymarketTarget: pair.from === 'predictions' ? BSC_USDT_TARGET : null,
        proxyAddress: PROXY,
    }).execute;
    return null;
}

async function run(pair: TransferPair, fromToken: SwapToken | null = pair.from === 'tokens' ? POLYGON_USDC : null) {
    await act(async () => {
        root.render(createElement(Harness, { pair, fromToken }));
    });
    await act(async () => {
        execute();
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.loadAndActivate({ locale: 'en', messages: {} });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    root = createRoot(document.createElement('div'));
    queryClient.clear();
    mocks.withdrawOptions.length = 0;
    mocks.depositOptions.length = 0;
    for (const list of Object.values(mocks.fundOptions)) list.length = 0;
    for (const fake of [mocks.addFunds, mocks.depositToHyperliquid, mocks.perpsWithdraw, mocks.polymarketWithdraw]) {
        fake.mutate.mockReset();
        fake.mutateAsync.mockReset();
    }
    mocks.withdraw.mockReset();
    mocks.deposit.mockReset();
    mocks.perpsWithdrawQuote.mockReset().mockRejectedValue(new Error('no quote'));
    mocks.getPolymarketWithdrawAmount.mockReset().mockRejectedValue(new Error('no preview'));
    // The EOA held 3 USDC/USDT (raw) before leg A; by default leg B spends the typed amount.
    mocks.readTokenBalance.mockReset().mockResolvedValue(3_000_000n);
    mocks.clampAmountToDelivered.mockReset().mockImplementation(async ({ amount }: { amount: string }) => amount);
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
});

describe('useTransferExecution — Cards legs', () => {
    it('Cards → Tokens withdraws the USD amount to the embedded EVM wallet and goes home', async () => {
        let skipActive: boolean | undefined;
        mocks.withdraw.mockImplementation(async () => {
            skipActive = isPinCodeSkipActive();
            return status(RenaissTransferStatus.Success);
        });
        await run({ from: 'cards', to: 'tokens' });

        // To the user's own Tokens account: no up-front PIN prompt (the hook still asks on 2653).
        expect(skipActive).toBe(true);
        expect(isPinCodeSkipActive()).toBe(false);
        expect(mocks.withdrawOptions[0]).toEqual({ kind: 'transfer' });
        expect(mocks.withdraw).toHaveBeenCalledWith({ usd: '12.5', toAddress: ME });
        // The executor draws the progress toast; the leg only reports its phase.
        expect(enqueueLoadingMessage).not.toHaveBeenCalled();
        expect(enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('Tokens → Cards deposits the typed amount of the picked token and remembers the pick', async () => {
        mocks.deposit.mockResolvedValue(status(RenaissTransferStatus.Success));
        await run({ from: 'tokens', to: 'cards' });

        expect(mocks.depositOptions[0]).toEqual({ kind: 'transfer' });
        expect(mocks.deposit).toHaveBeenCalledWith({
            amount: '12.5',
            token: { chainId: 137, address: POLYGON_USDC.address, decimals: 6, symbol: 'USDC', price: 1 },
            onAccountStatus: expect.any(Function),
        });
        expect(mocks.withdraw).not.toHaveBeenCalled();
        expect(store.set).toHaveBeenCalledTimes(1);
        expect(enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('a pending deposit does not remember the pick', async () => {
        mocks.deposit.mockResolvedValue(status(RenaissTransferStatus.Pending));
        await run({ from: 'tokens', to: 'cards' });

        expect(store.set).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('Tokens → Cards without a token fails before depositing', async () => {
        await run({ from: 'tokens', to: 'cards' }, null);

        expect(mocks.deposit).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('a pending status past the deadline is not an error and still goes home', async () => {
        mocks.withdraw.mockResolvedValue(status(RenaissTransferStatus.Pending));
        await run({ from: 'cards', to: 'tokens' });

        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('a backend fail shows its error and stays on the form', async () => {
        mocks.withdraw.mockRejectedValue(new RenaissTransferFailedError(status(RenaissTransferStatus.Fail)));
        await run({ from: 'cards', to: 'tokens' });

        expect(enqueueErrorMessage).toHaveBeenCalledWith(expect.anything(), { description: 'Safe not deployed' });
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('a rejected signature returns to the form silently', async () => {
        mocks.deposit.mockRejectedValue(new UserRejectedRequestError(new Error('User rejected the request.')));
        await run({ from: 'tokens', to: 'cards' });

        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('missing native gas reports the gas error', async () => {
        mocks.deposit.mockRejectedValue(new InsufficientGasError());
        await run({ from: 'tokens', to: 'cards' });

        expect(enqueueErrorMessage).toHaveBeenCalledTimes(1);
        expect(vi.mocked(enqueueErrorMessage).mock.calls[0]).toHaveLength(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('a first deposit says the Cards account is being set up, then switches back to the transfer copy (AC-38)', async () => {
        mocks.deposit.mockImplementation(
            async ({ onAccountStatus }: { onAccountStatus?: (status: 'setting-up' | 'ready') => void }) => {
                onAccountStatus?.('setting-up');
                onAccountStatus?.('ready');
                return status(RenaissTransferStatus.Success);
            },
        );
        await run({ from: 'tokens', to: 'cards' });

        expect(texts(enqueueLoadingMessage)).toEqual([
            'Setting up your Cards account…',
            'Transferring to your Cards account...',
        ]);
        // One toast slot: each step replaces the previous one.
        const options = vi.mocked(enqueueLoadingMessage).mock.calls.map((call) => call[1]);
        expect(options.every((option) => option?.toastId === 'unified-transfer')).toBe(true);
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
    });

    it('an account setup that times out asks to try again later instead of the raw error', async () => {
        mocks.deposit.mockRejectedValue(new RenaissAccountTimeoutError());
        await run({ from: 'tokens', to: 'cards' });

        expect(texts(enqueueErrorMessage)).toEqual([
            'Setting up your Cards account is taking longer than expected. Please try again in a few minutes.',
        ]);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('a deposit still processing at the deadline points at the balance, not History', async () => {
        mocks.deposit.mockResolvedValue(status(RenaissTransferStatus.Pending));
        await run({ from: 'tokens', to: 'cards' });

        expect(texts(enqueueSuccessMessage)).toEqual(['Still processing. Your balance will update once it settles.']);
    });
});

/** The Cards composites (D-cards-composites): two legs through the Tokens account. */
describe('useTransferExecution — Cards → Predictions/Perps (leg A: Cards withdraw into Arbitrum USDC)', () => {
    const ARB_USDC_DESTINATION = { chainId: ARBITRUM_CHAIN_ID, tokenAddress: ARBITRUM_USDC_ADDRESS, decimals: 6 };

    it('Cards → Perps: withdraws Arbitrum USDC to the EOA, then deposits what arrived to Hyperliquid', async () => {
        mocks.withdraw.mockResolvedValue({
            ...status(RenaissTransferStatus.Success),
            method: 'relay',
            received: '12.3',
        });
        mocks.depositToHyperliquid.mutateAsync.mockResolvedValue(undefined);
        await run({ from: 'cards', to: 'perps' });

        expect(mocks.withdraw).toHaveBeenCalledWith({ usd: '12.5', toAddress: ME, destination: ARB_USDC_DESTINATION });
        expect(mocks.fundOptions.depositToHyperliquid.at(-1)).toMatchObject({ depositToken: arbUsdcTokenFallback });
        // The Arbitrum USDC balance read before leg A: leg B spends only what leg A delivered (FW-8277).
        expect(mocks.readTokenBalance).toHaveBeenCalledWith({
            walletAddress: ME,
            tokenAddress: ARBITRUM_USDC_ADDRESS,
            chainId: ARBITRUM_CHAIN_ID,
        });
        expect(mocks.depositToHyperliquid.mutateAsync).toHaveBeenCalledWith({ amount: '12.5', baseline: 3_000_000n });
        expect(mocks.depositToHyperliquid.mutate).not.toHaveBeenCalled();
        expect(mocks.withdraw.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.depositToHyperliquid.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('Cards → Predictions: adds funds once the withdraw delivered', async () => {
        mocks.withdraw.mockResolvedValue({ ...status(RenaissTransferStatus.Success), method: 'relay', received: '13' });
        mocks.addFunds.mutateAsync.mockResolvedValue(undefined);
        await run({ from: 'cards', to: 'predictions' });

        expect(mocks.withdraw).toHaveBeenCalledWith({ usd: '12.5', toAddress: ME, destination: ARB_USDC_DESTINATION });
        expect(mocks.fundOptions.addFunds.at(-1)).toMatchObject({
            depositToken: arbUsdcTokenFallback,
            polymarketAddress: PROXY,
        });
        expect(mocks.addFunds.mutateAsync).toHaveBeenCalledWith({ amount: '12.5', baseline: 3_000_000n });
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
    });

    it('a leg A still pending at the deadline says where the funds are heading, skips leg B and goes home', async () => {
        mocks.withdraw.mockResolvedValue(status(RenaissTransferStatus.Pending));
        await run({ from: 'cards', to: 'perps' });

        expect(mocks.depositToHyperliquid.mutateAsync).not.toHaveBeenCalled();
        expect(texts(enqueueSuccessMessage)).toEqual([
            'It will arrive in your Tokens account. Transfer it to your {toLabel} once it lands.',
        ]);
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('a failing leg A reports its error and never deposits', async () => {
        mocks.withdraw.mockRejectedValue(new RenaissTransferFailedError(status(RenaissTransferStatus.Fail)));
        await run({ from: 'cards', to: 'predictions' });

        expect(mocks.addFunds.mutateAsync).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).toHaveBeenCalledWith(expect.anything(), { description: 'Safe not deployed' });
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('a failing leg B reassures that the funds are safe in the Tokens account', async () => {
        mocks.withdraw.mockResolvedValue({
            ...status(RenaissTransferStatus.Success),
            method: 'relay',
            received: '12.4',
        });
        mocks.addFunds.mutateAsync.mockRejectedValue(new Error('swap failed'));
        await run({ from: 'cards', to: 'predictions' });

        expect(mocks.addFunds.mutateAsync).toHaveBeenCalledWith({ amount: '12.5', baseline: 3_000_000n });
        expect(texts(enqueueSuccessMessage)).toEqual(['Your funds are safe in your Firefly Token account.']);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('an uncertain leg B does not claim funds are still safe in the Tokens account', async () => {
        mocks.withdraw.mockResolvedValue({
            ...status(RenaissTransferStatus.Success),
            method: 'relay',
            received: '12.4',
        });
        mocks.addFunds.mutateAsync.mockRejectedValue(
            new TransactionStatusUncertainError('operation was aborted due to timeout'),
        );
        await run({ from: 'cards', to: 'predictions' });

        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
    });
});

describe('useTransferExecution — Perps/Predictions → Cards (leg B: Cards deposit of BSC USDT)', () => {
    const BSC_USDT_TOKEN = { chainId: 56, address: BSC_USDT, decimals: 18, symbol: 'USDT' };

    it('Perps → Cards: withdraws BSC USDT, then deposits what arrived (cut to the typed amount) into Cards', async () => {
        mocks.perpsWithdrawQuote.mockResolvedValue({
            details: { currencyOut: { currency: { decimals: 18 }, minimumAmount: '12300000000000000000' } },
        });
        mocks.perpsWithdraw.mutateAsync.mockResolvedValue({ status: 'success' });
        mocks.clampAmountToDelivered.mockResolvedValue('12.3');
        mocks.deposit.mockResolvedValue(status(RenaissTransferStatus.Success));
        await run({ from: 'perps', to: 'cards' });

        // The amount is what leaves the account: the withdraw sends it less the 1 USDC transfer gas.
        expect(mocks.perpsWithdraw.mutateAsync).toHaveBeenCalledWith({
            amount: '11.5',
            destinationChainId: 56,
            destinationCurrency: BSC_USDT,
            onProgress: expect.any(Function),
            onDelayed: expect.any(Function),
        });
        // The BSC USDT balance read before leg A, so leg B spends only what the bridge delivered (FW-8277).
        expect(mocks.readTokenBalance).toHaveBeenCalledWith({ walletAddress: ME, tokenAddress: BSC_USDT, chainId: 56 });
        expect(mocks.clampAmountToDelivered).toHaveBeenCalledWith({
            walletAddress: ME,
            tokenAddress: BSC_USDT,
            chainId: 56,
            decimals: 18,
            amount: '12.5',
            baseline: 3_000_000n,
        });
        expect(mocks.deposit).toHaveBeenCalledWith({
            amount: '12.3',
            token: BSC_USDT_TOKEN,
            onAccountStatus: expect.any(Function),
        });
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(store.set).not.toHaveBeenCalled();
    });

    it('Perps → Cards: a delayed bridge stops before the deposit', async () => {
        mocks.perpsWithdraw.mutateAsync.mockImplementation((params: { onDelayed?: (status: unknown) => void }) => {
            params.onDelayed?.({ status: 'delayed' });
            return Promise.resolve({ status: 'delayed' });
        });
        await run({ from: 'perps', to: 'cards' });

        expect(mocks.deposit).not.toHaveBeenCalled();
        expect(texts(enqueueSuccessMessage)).toEqual([
            'Your withdrawal is arriving later than usual.',
            'It will arrive in your Tokens account. Transfer it to your {toLabel} once it lands.',
        ]);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
    });

    it('Predictions → Cards: withdraws the whitelisted BSC USDT, then deposits what arrived', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockResolvedValue({ hash: '0xpoly' });
        mocks.clampAmountToDelivered.mockResolvedValue('12.2');
        mocks.deposit.mockResolvedValue(status(RenaissTransferStatus.Success));
        await run({ from: 'predictions', to: 'cards' });

        // The executor settles the transfer: the fund hook leaves the outcome to its caller.
        expect(mocks.fundOptions.polymarket.at(-1)).toMatchObject({
            targetToken: BSC_USDT_TARGET,
            amount: '12.5',
            settledByCaller: true,
        });
        expect(mocks.polymarketWithdraw.mutateAsync).toHaveBeenCalledWith({ amount: '12.5' });
        expect(mocks.clampAmountToDelivered).toHaveBeenCalledWith(
            expect.objectContaining({ tokenAddress: BSC_USDT, amount: '12.5', baseline: 3_000_000n }),
        );
        expect(mocks.deposit).toHaveBeenCalledWith({
            amount: '12.2',
            token: BSC_USDT_TOKEN,
            onAccountStatus: expect.any(Function),
        });
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
    });

    it('Predictions → Cards: a leg B without gas reports it and that the funds are safe', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockResolvedValue({ hash: '0xpoly' });
        mocks.deposit.mockRejectedValue(new InsufficientGasError());
        await run({ from: 'predictions', to: 'cards' });

        // Everything typed arrived: leg B deposits the typed amount.
        expect(mocks.deposit).toHaveBeenCalledWith({
            amount: '12.5',
            token: BSC_USDT_TOKEN,
            onAccountStatus: expect.any(Function),
        });
        expect(texts(enqueueErrorMessage)).toEqual(['Not enough gas to pay the network fee.']);
        expect(texts(enqueueSuccessMessage)).toEqual(['Your funds are safe in your Firefly Token account.']);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });
});
