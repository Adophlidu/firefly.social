/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { FundsNotArrivedError } from '#/constants/error.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS, arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { closeSnackbar, enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { enqueueTransferProgress } from '#/helpers/transfer/enqueueTransferProgress.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import type { PolymarketWithdrawTarget } from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import { type TransferExecutionContext, useTransferExecution } from '#/hooks/transfer/useTransferExecution.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { store } from '#/store/index.js';

/**
 * Characterization of the Transfer executor on the account adapters. The fund hooks are mocked, so
 * what is pinned is what the executor and the adapters do around them: every leg is awaited, the
 * executor owns the progress toast, the success toast and the navigation, and a failing leg is left
 * to report itself (the hooks' own error toasts are not visible here).
 */

const PROXY = '0x00000000000000000000000000000000000000bb';
const TOAST_ID = 'unified-transfer';
const AMOUNT = '12.5';

const FROM_TOKEN = {
    address: '0x0000000000000000000000000000000000000c01',
    chainId: 8453,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    price: 1,
    balance: '40',
} as unknown as SwapToken;

const POLYMARKET_TARGET: PolymarketWithdrawTarget = {
    id: '0x0000000000000000000000000000000000000d01',
    chainId: 137,
    symbol: 'USDC.e',
    decimals: 6,
};

interface FakeMutation {
    isPending: boolean;
    mutateAsync: ReturnType<typeof vi.fn>;
}

const mocks = vi.hoisted(() => {
    const mutation = () => ({ isPending: false, mutateAsync: vi.fn() });
    return {
        navigate: vi.fn(),
        readTokenBalance: vi.fn(async () => 3_000_000n),
        addFunds: mutation(),
        depositToHyperliquid: mutation(),
        polymarketWithdraw: mutation(),
        perpsWithdraw: mutation(),
        options: {
            addFunds: [] as unknown[],
            depositToHyperliquid: [] as unknown[],
            polymarketWithdraw: [] as unknown[],
        },
    };
});

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/helpers/transfer/clampAmountToDelivered.js', () => ({ readTokenBalance: mocks.readTokenBalance }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({
        evmAddress: '0x0000000000000000000000000000000000000e0a',
        solanaAddress: null,
        isPrivyReady: true,
        isLoading: false,
    }),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));
vi.mock('#/helpers/transfer/enqueueTransferProgress.js', () => ({ enqueueTransferProgress: vi.fn() }));
vi.mock('#/hooks/bet/useAddFunds.js', () => ({
    useAddFunds: (options: unknown) => {
        mocks.options.addFunds.push(options);
        return mocks.addFunds;
    },
}));
vi.mock('#/hooks/perps/useDepositToHyperliquid.js', () => ({
    useDepositToHyperliquid: (options: unknown) => {
        mocks.options.depositToHyperliquid.push(options);
        return mocks.depositToHyperliquid;
    },
}));
vi.mock('#/hooks/perps/usePerpsWithdraw.js', () => ({ usePerpsWithdraw: () => mocks.perpsWithdraw }));
vi.mock('#/hooks/transfer/usePolymarketWithdrawToWallet.js', () => ({
    usePolymarketWithdrawToWallet: (options: unknown) => {
        mocks.options.polymarketWithdraw.push(options);
        return mocks.polymarketWithdraw;
    },
}));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));
vi.mock('#/store/transfer/transferSettings.js', () => ({
    transferTokenAtom: (from: string, to: string | null) => `atom:${from}:${to}`,
}));

/** The source text of a `<Trans>` toast message. */
function text(node: unknown): string {
    const props = (node as { props?: { message?: string; id?: string } } | null)?.props;
    return props?.message ?? props?.id ?? String(node);
}

/** What the progress toast was told so far, as `leg:phase`. */
function progress(): string[] {
    return vi.mocked(enqueueTransferProgress).mock.calls.map(([, leg, phase]) => `${leg}:${phase}`);
}

function texts(fn: unknown): string[] {
    return vi.mocked(fn as (...args: unknown[]) => unknown).mock.calls.map((call) => text(call[0]));
}

const FAKES = (): Record<string, FakeMutation> => ({
    addFunds: mocks.addFunds,
    depositToHyperliquid: mocks.depositToHyperliquid,
    polymarketWithdraw: mocks.polymarketWithdraw,
    perpsWithdraw: mocks.perpsWithdraw,
});

function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

let result: ReturnType<typeof useTransferExecution>;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness(props: TransferExecutionContext) {
    result = useTransferExecution(props);
    return null;
}

async function mount(pair: TransferPair, overrides: Partial<TransferExecutionContext> = {}) {
    await act(async () => {
        root.render(
            createElement(Harness, {
                pair,
                amount: AMOUNT,
                fromToken: pair.from === 'tokens' ? FROM_TOKEN : null,
                polymarketTarget: pair.from === 'predictions' ? POLYMARKET_TARGET : null,
                proxyAddress: PROXY,
                ...overrides,
            }),
        );
    });
}

async function flush() {
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
}

async function run(pair: TransferPair, overrides: Partial<TransferExecutionContext> = {}) {
    await mount(pair, overrides);
    await act(async () => {
        result.execute();
    });
    await flush();
}

const delayedPerpsWithdraw = (params: { onDelayed?: (status: unknown) => void }) => {
    const status = { status: 'delayed' };
    params.onDelayed?.(status);
    return Promise.resolve(status);
};

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.loadAndActivate({ locale: 'en', messages: {} });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    root = createRoot(document.createElement('div'));
    for (const list of Object.values(mocks.options)) list.length = 0;
    for (const fake of Object.values(FAKES())) {
        fake.isPending = false;
        fake.mutateAsync.mockReset();
    }
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
});

describe('useTransferExecution — hook options per leg', () => {
    it('Tokens → Predictions feeds useAddFunds the picked token and the Polymarket proxy', async () => {
        await mount({ from: 'tokens', to: 'predictions' });

        expect(mocks.options.addFunds.at(-1)).toEqual({
            depositToken: FROM_TOKEN,
            polymarketAddress: PROXY,
            amount: AMOUNT,
            toastId: TOAST_ID,
            settledByCaller: true,
            onProgress: expect.any(Function),
        });
        expect(mocks.options.depositToHyperliquid.at(-1)).toEqual({
            depositToken: FROM_TOKEN,
            amount: AMOUNT,
            toastId: TOAST_ID,
            settledByCaller: true,
            onProgress: expect.any(Function),
        });
    });

    it('a Tokens leg without a token passes no deposit token', async () => {
        await mount({ from: 'tokens', to: 'perps' }, { fromToken: null });

        expect(mocks.options.depositToHyperliquid.at(-1)).toMatchObject({ depositToken: undefined });
        expect(mocks.options.addFunds.at(-1)).toMatchObject({ depositToken: undefined });
    });

    it.each([
        ['predictions', 'tokens'],
        ['perps', 'tokens'],
        ['predictions', 'perps'],
        ['perps', 'predictions'],
    ] as const)('%s → %s deposits Arbitrum USDC on any leg B', async (from, to) => {
        await mount({ from, to });

        expect(mocks.options.addFunds.at(-1)).toMatchObject({ depositToken: arbUsdcTokenFallback, amount: AMOUNT });
        expect(mocks.options.depositToHyperliquid.at(-1)).toMatchObject({
            depositToken: arbUsdcTokenFallback,
            amount: AMOUNT,
        });
    });

    it.each([
        ['predictions', 'tokens'],
        ['predictions', 'perps'],
        ['perps', 'predictions'],
        ['tokens', 'predictions'],
    ] as const)('%s → %s: the Polymarket withdraw leaves its success to the executor', async (from, to) => {
        await mount({ from, to });

        expect(mocks.options.polymarketWithdraw.at(-1)).toEqual({
            targetToken: from === 'predictions' ? POLYMARKET_TARGET : null,
            proxyAddress: PROXY,
            amount: AMOUNT,
            toastId: TOAST_ID,
            settledByCaller: true,
            onProgress: expect.any(Function),
        });
    });
});

describe('useTransferExecution — single legs', () => {
    it('Tokens → Predictions awaits useAddFunds, then remembers the token, toasts and goes home', async () => {
        mocks.addFunds.mutateAsync.mockResolvedValue(PROXY);
        await run({ from: 'tokens', to: 'predictions' });

        // The leg deposits the amount it was called with, not the one the hook rendered with.
        expect(mocks.addFunds.mutateAsync).toHaveBeenCalledTimes(1);
        expect(mocks.addFunds.mutateAsync).toHaveBeenCalledWith({ amount: AMOUNT });
        expect(store.set).toHaveBeenCalledWith('atom:tokens:predictions', {
            tokenId: FROM_TOKEN.address,
            chainId: FROM_TOKEN.chainId,
        });

        for (const name of ['depositToHyperliquid', 'polymarketWithdraw', 'perpsWithdraw'] as const) {
            expect(mocks[name].mutateAsync).not.toHaveBeenCalled();
        }
        expect(progress()).toEqual(['deposit:preparing']);
        expect(vi.mocked(enqueueTransferProgress).mock.calls[0]?.[0]).toBe(TOAST_ID);
        expect(vi.mocked(enqueueTransferProgress).mock.invocationCallOrder[0]).toBeLessThan(
            mocks.addFunds.mutateAsync.mock.invocationCallOrder[0]!,
        );
        // The executor settles the leg: the progress toast goes, the account's own message shows.
        expect(closeSnackbar).toHaveBeenCalledTimes(1);
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        expect(texts(enqueueSuccessMessage)).toEqual(['Your funds are now in your predict wallet.']);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
    });

    it('Tokens → Perps awaits useDepositToHyperliquid, then remembers the token, toasts and goes home', async () => {
        mocks.depositToHyperliquid.mutateAsync.mockResolvedValue(undefined);
        await run({ from: 'tokens', to: 'perps' });

        expect(mocks.depositToHyperliquid.mutateAsync).toHaveBeenCalledTimes(1);
        expect(mocks.depositToHyperliquid.mutateAsync).toHaveBeenCalledWith({ amount: AMOUNT });
        expect(store.set).toHaveBeenCalledWith('atom:tokens:perps', {
            tokenId: FROM_TOKEN.address,
            chainId: FROM_TOKEN.chainId,
        });

        expect(mocks.addFunds.mutateAsync).not.toHaveBeenCalled();
        expect(mocks.readTokenBalance).not.toHaveBeenCalled();
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer submitted. Funds will appear on Hyperliquid shortly.']);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });

    it('a Tokens leg without a token remembers nothing', async () => {
        mocks.depositToHyperliquid.mutateAsync.mockResolvedValue(undefined);
        await run({ from: 'tokens', to: 'perps' }, { fromToken: null });

        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(store.set).not.toHaveBeenCalled();
    });

    it('a failing deposit out of the Tokens account is left to its hook: nothing remembered, no toast, no navigation', async () => {
        mocks.addFunds.mutateAsync.mockRejectedValue(new Error('swap failed'));
        await run({ from: 'tokens', to: 'predictions' });

        expect(store.set).not.toHaveBeenCalled();
        // The mocked hook's own "Failed to add funds." is not visible here; the executor adds nothing.
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });

    it('is pending from the click until a single leg settles', async () => {
        const leg = deferred<unknown>();
        mocks.addFunds.mutateAsync.mockReturnValue(leg.promise);
        await mount({ from: 'tokens', to: 'predictions' });

        await act(async () => {
            result.execute();
        });
        expect(result.isPending).toBe(true);

        await act(async () => {
            leg.resolve(PROXY);
        });
        await flush();
        expect(result.isPending).toBe(false);
    });

    it('Predictions → Tokens awaits usePolymarketWithdrawToWallet with the amount alone, then toasts and goes home', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockResolvedValue({ hash: '0xhash' });
        await run({ from: 'predictions', to: 'tokens' });

        expect(mocks.polymarketWithdraw.mutateAsync).toHaveBeenCalledTimes(1);
        expect(mocks.polymarketWithdraw.mutateAsync).toHaveBeenCalledWith({ amount: AMOUNT });
        expect(progress()).toEqual(['withdraw:preparing']);
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        expect(texts(enqueueSuccessMessage)).toEqual(['Your funds have been withdrawn to your Firefly wallet.']);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(store.set).not.toHaveBeenCalled();
    });

    describe('Perps → Tokens', () => {
        it('withdraws to Arbitrum USDC under a loading toast, then toasts "Transfer completed." and goes home', async () => {
            mocks.perpsWithdraw.mutateAsync.mockResolvedValue({ status: 'success' });
            await run({ from: 'perps', to: 'tokens' });

            expect(mocks.perpsWithdraw.mutateAsync).toHaveBeenCalledTimes(1);
            expect(mocks.perpsWithdraw.mutateAsync).toHaveBeenCalledWith({
                amount: AMOUNT,
                destinationChainId: ARBITRUM_CHAIN_ID,
                destinationCurrency: ARBITRUM_USDC_ADDRESS,
                onDelayed: expect.any(Function),
                onProgress: expect.any(Function),
            });
            expect(ARBITRUM_CHAIN_ID).toBe(42161);
            expect(progress()).toEqual(['withdraw:preparing']);
            expect(vi.mocked(enqueueTransferProgress).mock.invocationCallOrder[0]).toBeLessThan(
                mocks.perpsWithdraw.mutateAsync.mock.invocationCallOrder[0]!,
            );
            expect(closeSnackbar).toHaveBeenCalledTimes(1);
            expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
            expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
            expect(mocks.navigate).toHaveBeenCalledTimes(1);
            expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
            expect(enqueueErrorMessage).not.toHaveBeenCalled();
            expect(store.set).not.toHaveBeenCalled();
        });

        it('a delayed bridge toasts "arriving later" (not "Transfer completed.") and navigates home once', async () => {
            mocks.perpsWithdraw.mutateAsync.mockImplementation(delayedPerpsWithdraw);
            await run({ from: 'perps', to: 'tokens' });

            expect(texts(enqueueSuccessMessage)).toEqual(['Your withdrawal is arriving later than usual.']);
            expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
            expect(mocks.navigate).toHaveBeenCalledTimes(1);
            expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
            expect(enqueueErrorMessage).not.toHaveBeenCalled();
        });

        it('a failure closes its loading toast and reports "Withdrawal failed." on the form', async () => {
            mocks.perpsWithdraw.mutateAsync.mockRejectedValue(new Error('bridge down'));
            await run({ from: 'perps', to: 'tokens' });

            expect(progress()).toEqual(['withdraw:preparing']);
            expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
            expect(vi.mocked(enqueueTransferProgress).mock.invocationCallOrder[0]).toBeLessThan(
                vi.mocked(closeSnackbar).mock.invocationCallOrder[0]!,
            );
            expect(texts(enqueueErrorMessage)).toEqual(['Withdrawal failed.']);
            // A generic error maps to the generic user-facing hint.
            const options = vi.mocked(enqueueErrorMessage).mock.calls[0]?.[1] as { description: unknown };
            expect(Object.keys(options)).toEqual(['description']);
            expect(text(options.description)).toBe('Something went wrong.');
            expect(enqueueSuccessMessage).not.toHaveBeenCalled();
            expect(mocks.navigate).not.toHaveBeenCalled();
        });
    });

    it('an unknown or unset destination does nothing', async () => {
        await run({ from: 'tokens', to: null });
        await run({ from: 'perps', to: 'perps' });

        for (const fake of Object.values(FAKES())) {
            expect(fake.mutateAsync).not.toHaveBeenCalled();
        }
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });
});

describe('useTransferExecution — isPending', () => {
    it.each(['addFunds', 'depositToHyperliquid', 'polymarketWithdraw', 'perpsWithdraw'])(
        'is true while %s is pending, whatever the leg',
        async (name) => {
            FAKES()[name]!.isPending = true;
            await mount({ from: 'tokens', to: 'predictions' });
            expect(result.isPending).toBe(true);
        },
    );

    it('is false when every hook is idle', async () => {
        await mount({ from: 'perps', to: 'predictions' });
        expect(result.isPending).toBe(false);
        expect(result.toastId).toBe(TOAST_ID);
    });
});

describe('useTransferExecution — Predictions → Perps (composite)', () => {
    const pair: TransferPair = { from: 'predictions', to: 'perps' };

    it('runs leg A (Polymarket withdraw, no navigation) then leg B (Hyperliquid deposit of Arbitrum USDC)', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockResolvedValue(undefined);
        mocks.depositToHyperliquid.mutateAsync.mockResolvedValue({ ok: true });
        await run(pair);

        expect(mocks.polymarketWithdraw.mutateAsync).toHaveBeenCalledWith({ amount: AMOUNT });
        // The Arbitrum USDC balance read before leg A, so leg B spends only what leg A delivered.
        expect(mocks.readTokenBalance).toHaveBeenCalledWith({
            walletAddress: '0x0000000000000000000000000000000000000e0a',
            tokenAddress: ARBITRUM_USDC_ADDRESS,
            chainId: ARBITRUM_CHAIN_ID,
        });
        expect(mocks.readTokenBalance.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.polymarketWithdraw.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(mocks.depositToHyperliquid.mutateAsync).toHaveBeenCalledWith({ amount: AMOUNT, baseline: 3_000_000n });
        expect(mocks.options.depositToHyperliquid.at(-1)).toEqual({
            depositToken: arbUsdcTokenFallback,
            amount: AMOUNT,
            toastId: TOAST_ID,
            settledByCaller: true,
            onProgress: expect.any(Function),
        });
        expect(mocks.polymarketWithdraw.mutateAsync.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.depositToHyperliquid.mutateAsync.mock.invocationCallOrder[0]!,
        );
        // One toast follows both legs: it moves on to the deposit once leg A delivered, without closing.
        expect(progress()).toEqual(['withdraw:preparing', 'deposit:preparing']);
        expect(vi.mocked(enqueueTransferProgress).mock.invocationCallOrder[1]).toBeGreaterThan(
            mocks.polymarketWithdraw.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(vi.mocked(enqueueTransferProgress).mock.invocationCallOrder[1]).toBeLessThan(
            mocks.depositToHyperliquid.mutateAsync.mock.invocationCallOrder[0]!,
        );
        // It closes once, after the deposit, and a composite keeps the executor's own completion message.
        expect(closeSnackbar).toHaveBeenCalledTimes(1);
        expect(vi.mocked(closeSnackbar).mock.invocationCallOrder[0]).toBeGreaterThan(
            mocks.depositToHyperliquid.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(mocks.perpsWithdraw.mutateAsync).not.toHaveBeenCalled();
        expect(store.set).not.toHaveBeenCalled();
    });

    it('is composing (pending) from leg A until leg B settles', async () => {
        const legA = deferred<void>();
        const legB = deferred<unknown>();
        mocks.polymarketWithdraw.mutateAsync.mockReturnValue(legA.promise);
        mocks.depositToHyperliquid.mutateAsync.mockReturnValue(legB.promise);
        await mount(pair);
        expect(result.isPending).toBe(false);

        await act(async () => {
            result.execute();
        });
        expect(result.isPending).toBe(true);

        await act(async () => {
            legA.resolve();
        });
        expect(mocks.depositToHyperliquid.mutateAsync).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(true);

        await act(async () => {
            legB.resolve({ ok: true });
        });
        await flush();
        expect(result.isPending).toBe(false);
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
    });

    it('a failing leg B raises the "funds are safe" toast and stays on the form', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockResolvedValue(undefined);
        mocks.depositToHyperliquid.mutateAsync.mockRejectedValue(new Error('deposit failed'));
        await run(pair);

        expect(texts(enqueueSuccessMessage)).toEqual(['Your funds are safe in your Firefly Token account.']);
        expect(vi.mocked(enqueueSuccessMessage).mock.calls[0]?.[1]).toEqual({ toastId: TOAST_ID });
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });

    it('a leg B that saw nothing arrive yet says the withdrawal is late and goes home', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockResolvedValue(undefined);
        mocks.depositToHyperliquid.mutateAsync.mockRejectedValue(new FundsNotArrivedError());
        await run(pair);

        expect(texts(enqueueSuccessMessage)).toEqual(['Your withdrawal is arriving later than usual.']);
        expect(vi.mocked(enqueueSuccessMessage).mock.calls[0]?.[1]).toEqual({ toastId: TOAST_ID });
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(result.isPending).toBe(false);
    });

    it('moves nothing and says so when the baseline cannot be read', async () => {
        mocks.readTokenBalance.mockRejectedValueOnce(new Error('RPC unreachable'));
        await run(pair);

        expect(mocks.polymarketWithdraw.mutateAsync).not.toHaveBeenCalled();
        expect(mocks.depositToHyperliquid.mutateAsync).not.toHaveBeenCalled();
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        expect(texts(enqueueErrorMessage)).toEqual(['Network error. Please try again.']);
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });

    it('a failing leg A leaves its error to the Polymarket hook: no "funds are safe", no leg B', async () => {
        mocks.polymarketWithdraw.mutateAsync.mockRejectedValue(new Error('withdraw failed'));
        await run(pair);

        expect(mocks.depositToHyperliquid.mutateAsync).not.toHaveBeenCalled();
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        // The mocked hook's own "Failed to withdraw." is not visible here; the executor adds nothing.
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });
});

describe('useTransferExecution — Perps → Predictions (composite)', () => {
    const pair: TransferPair = { from: 'perps', to: 'predictions' };

    it('runs leg A (perps withdraw to Arbitrum USDC, no navigation) then leg B (add funds with Arbitrum USDC)', async () => {
        mocks.perpsWithdraw.mutateAsync.mockResolvedValue({ status: 'success' });
        mocks.addFunds.mutateAsync.mockResolvedValue({ ok: true });
        await run(pair);

        expect(mocks.perpsWithdraw.mutateAsync).toHaveBeenCalledWith({
            amount: AMOUNT,
            destinationChainId: ARBITRUM_CHAIN_ID,
            destinationCurrency: ARBITRUM_USDC_ADDRESS,
            onDelayed: expect.any(Function),
            onProgress: expect.any(Function),
        });
        // The Arbitrum USDC balance read before leg A, so leg B spends only what leg A delivered.
        expect(mocks.readTokenBalance).toHaveBeenCalledWith({
            walletAddress: '0x0000000000000000000000000000000000000e0a',
            tokenAddress: ARBITRUM_USDC_ADDRESS,
            chainId: ARBITRUM_CHAIN_ID,
        });
        expect(mocks.readTokenBalance.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.perpsWithdraw.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(mocks.addFunds.mutateAsync).toHaveBeenCalledWith({ amount: AMOUNT, baseline: 3_000_000n });
        expect(mocks.options.addFunds.at(-1)).toEqual({
            depositToken: arbUsdcTokenFallback,
            polymarketAddress: PROXY,
            amount: AMOUNT,
            toastId: TOAST_ID,
            settledByCaller: true,
            onProgress: expect.any(Function),
        });
        expect(mocks.perpsWithdraw.mutateAsync.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.addFunds.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(progress()).toEqual(['withdraw:preparing', 'deposit:preparing']);
        // Leg A leaves the toast up for the deposit: it closes once, after leg B.
        expect(closeSnackbar).toHaveBeenCalledTimes(1);
        expect(vi.mocked(closeSnackbar).mock.invocationCallOrder[0]).toBeGreaterThan(
            mocks.addFunds.mutateAsync.mock.invocationCallOrder[0]!,
        );
        expect(texts(enqueueSuccessMessage)).toEqual(['Transfer completed.']);
        // Leg A does not go home on its own: one navigation, after leg B.
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(mocks.polymarketWithdraw.mutateAsync).not.toHaveBeenCalled();
    });

    it('is composing (pending) from leg A until leg B settles; leg A alone does not navigate', async () => {
        const legA = deferred<unknown>();
        const legB = deferred<unknown>();
        mocks.perpsWithdraw.mutateAsync.mockReturnValue(legA.promise);
        mocks.addFunds.mutateAsync.mockReturnValue(legB.promise);
        await mount(pair);

        await act(async () => {
            result.execute();
        });
        expect(result.isPending).toBe(true);

        await act(async () => {
            legA.resolve({ status: 'success' });
        });
        expect(mocks.addFunds.mutateAsync).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(true);

        await act(async () => {
            legB.resolve({ ok: true });
        });
        await flush();
        expect(result.isPending).toBe(false);
    });

    it('a delayed leg A toasts "arriving later", stops the chain and navigates home once', async () => {
        mocks.perpsWithdraw.mutateAsync.mockImplementation(delayedPerpsWithdraw);
        await run(pair);

        expect(mocks.addFunds.mutateAsync).not.toHaveBeenCalled();
        expect(texts(enqueueSuccessMessage)).toEqual(['Your withdrawal is arriving later than usual.']);
        // No deposit will follow: the progress toast goes.
        expect(closeSnackbar).toHaveBeenCalledTimes(1);
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
        expect(result.isPending).toBe(false);
    });

    it('a failing leg B raises the "funds are safe" toast and stays on the form', async () => {
        mocks.perpsWithdraw.mutateAsync.mockResolvedValue({ status: 'success' });
        mocks.addFunds.mutateAsync.mockRejectedValue(new Error('swap failed'));
        await run(pair);

        expect(texts(enqueueSuccessMessage)).toEqual(['Your funds are safe in your Firefly Token account.']);
        expect(vi.mocked(enqueueSuccessMessage).mock.calls[0]?.[1]).toEqual({ toastId: TOAST_ID });
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });

    it('a failing leg A reports "Withdrawal failed.", never "funds are safe"', async () => {
        mocks.perpsWithdraw.mutateAsync.mockRejectedValue(new Error('bridge down'));
        await run(pair);

        expect(mocks.addFunds.mutateAsync).not.toHaveBeenCalled();
        expect(texts(enqueueErrorMessage)).toEqual(['Withdrawal failed.']);
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(closeSnackbar).toHaveBeenCalledWith(TOAST_ID);
        expect(mocks.navigate).not.toHaveBeenCalled();
        expect(result.isPending).toBe(false);
    });
});

describe('useTransferExecution — progress toast', () => {
    type Reporter = { onProgress: (phase: string) => void };

    it('redraws the toast with each phase a leg reports, and skips a repeated one', async () => {
        mocks.addFunds.mutateAsync.mockReturnValue(new Promise(() => {}));
        await run({ from: 'tokens', to: 'predictions' });
        const { onProgress } = mocks.options.addFunds.at(-1) as Reporter;

        // The executor already showed `preparing`.
        onProgress('preparing');
        onProgress('confirming');
        onProgress('confirming');
        onProgress('settling');

        expect(progress()).toEqual(['deposit:preparing', 'deposit:confirming', 'deposit:settling']);
    });

    it('follows the withdraw, then the deposit, of a composite on the same toast', async () => {
        const legA = deferred<void>();
        mocks.polymarketWithdraw.mutateAsync.mockReturnValue(legA.promise);
        mocks.depositToHyperliquid.mutateAsync.mockReturnValue(new Promise(() => {}));
        await mount({ from: 'predictions', to: 'perps' });
        await act(async () => {
            result.execute();
        });
        await flush();

        (mocks.options.polymarketWithdraw.at(-1) as Reporter).onProgress('bridging');
        await act(async () => {
            legA.resolve();
        });
        (mocks.options.depositToHyperliquid.at(-1) as Reporter).onProgress('checking-delivery');

        expect(progress()).toEqual([
            'withdraw:preparing',
            'withdraw:bridging',
            'deposit:preparing',
            'deposit:checking-delivery',
        ]);
    });

    it('a phase reported before any transfer started draws nothing', async () => {
        await mount({ from: 'tokens', to: 'predictions' });
        (mocks.options.addFunds.at(-1) as Reporter).onProgress('confirming');

        expect(enqueueTransferProgress).not.toHaveBeenCalled();
    });
});
