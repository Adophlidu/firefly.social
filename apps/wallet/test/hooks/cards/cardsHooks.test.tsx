/// @vitest-environment jsdom

import type { BuybackOffer, RenaissAccount, RenaissWalletFunding } from '@dimensiondev/renaiss/types';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { i18n } from '@lingui/core';
import { notifyManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { notifyCardsWalletChanged } from '#/helpers/cards/notifyCardsWalletChanged.js';
import { RenaissTransferFailedError } from '#/helpers/cards/waitForRenaissTransferStatus.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { useAcceptCardsBuyback } from '#/hooks/cards/useAcceptCardsBuyback.js';
import { useCardsCollection } from '#/hooks/cards/useCardsCollection.js';
import { useCardsDeposit } from '#/hooks/cards/useCardsDeposit.js';
import { useCardsHistory } from '#/hooks/cards/useCardsHistory.js';
import { useCardsPortfolioValue } from '#/hooks/cards/useCardsPortfolioValue.js';
import { useCardsWithdraw } from '#/hooks/cards/useCardsWithdraw.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import * as api from '#/providers/renaiss/renaissApi.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';
import { getRenaissAccountQueryOptions } from '#/queries/renaiss/getRenaissAccountQueryOptions.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

const mocks = vi.hoisted(() => ({
    /** The PIN check: no PIN by default (the callback gets no hash). */
    withPinCodeCheck: vi.fn(),
    sendTransaction: vi.fn(),
    waitForTransactionReceipt: vi.fn(),
    tryFreeGasTransaction: vi.fn(),
}));

vi.mock('#/store/fireflySession.js', async () => {
    const { atom } = await import('jotai');
    return { fireflySessionTokenAtom: atom<string | null>('session-token') };
});
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => true }));
// The status polls wait 3 s between reads; resolve at once.
vi.mock('@dimensiondev/utils/delay', () => ({ delay: vi.fn(async () => {}) }));
vi.mock('#/helpers/cards/notifyCardsWalletChanged.js', () => ({ notifyCardsWalletChanged: vi.fn() }));
vi.mock('#/helpers/withPinCodeCheck.js', () => ({ withPinCodeCheck: mocks.withPinCodeCheck }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueSuccessMessage: vi.fn(), enqueueErrorMessage: vi.fn() }));
vi.mock('#/helpers/swap/swapAnalytics.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/helpers/swap/swapAnalytics.js')>()),
    captureWalletTelemetryEvent: vi.fn(),
}));
vi.mock('#/providers/renaiss/renaissApi.js', () => ({
    getRenaissAccount: vi.fn(),
    createRenaissAccount: vi.fn(),
    getRenaissFunding: vi.fn(),
    getRenaissOwnedCards: vi.fn(),
    getBuybackOffers: vi.fn(),
    getRenaissCard: vi.fn(),
    submitBuyback: vi.fn(),
    getRenaissActivities: vi.fn(),
    getRenaissCardPacks: vi.fn(),
    prepareRenaissDeposit: vi.fn(),
    getRenaissDepositStatus: vi.fn(),
    submitRenaissWithdraw: vi.fn(),
    prepareRenaissWithdraw: vi.fn(),
    getRenaissWithdrawSession: vi.fn(),
    getRenaissWithdrawStatus: vi.fn(),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedEvmWalletContext: () => ({ address: '0x00000000000000000000000000000000000000aa' }),
}));
vi.mock('#/helpers/freeGas/tryFreeGasTransaction.js', () => ({ tryFreeGasTransaction: mocks.tryFreeGasTransaction }));
vi.mock('#/helpers/resolveEvmConnector.js', () => ({
    resolveEvmConnector: vi.fn(async () => null),
    switchEvmConnectorChain: vi.fn(),
}));
vi.mock('wagmi', () => ({ useConfig: () => ({}) }));
vi.mock('wagmi/actions', () => ({
    sendTransaction: mocks.sendTransaction,
    waitForTransactionReceipt: mocks.waitForTransactionReceipt,
}));

const SAFE = '0x00000000000000000000000000000000000000ff';
const ME = '0x00000000000000000000000000000000000000aa';
const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';
const POLYGON_USDC = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';
const ARB_USDC = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';

const READY_ACCOUNT: RenaissAccount = {
    network: 'mainnet',
    chainId: 56,
    ready: true,
    onboarded: true,
    ownerWalletAddress: SAFE,
    depositAddress: SAFE,
    fireflyWalletAddress: ME,
    permit2Approved: true,
};

const FUNDING = {
    walletAddress: SAFE,
    depositAddress: SAFE,
    chainId: 56,
    chainName: 'BNB Smart Chain',
    explorerUrl: 'https://bscscan.com/address/x',
    token: { symbol: 'USDT', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
    balances: { safeUsdt: '10000000000000000000' },
} as RenaissWalletFunding;

function offer(tokenId: string, name: string, bbbv: string, extra?: Partial<BuybackOffer>): BuybackOffer {
    return {
        packId: 'pack',
        vendingMachineAddress: '0xvm',
        buybackAuthorization: { buybackIds: [tokenId], token: '0xusdt', amount: '1' },
        buybackAmountInUsdt: '17000000000000000000',
        buybackBaseValueInUsd: bbbv,
        expiresAt: null,
        tokenId,
        checkoutId: `c-${tokenId}`,
        cardName: name,
        setName: null,
        cardNumber: null,
        tier: null,
        frontImageUrl: null,
        ...extra,
    };
}

function transferStatus(status: string, error: string | null = null) {
    return {
        hash: '0xhash',
        status,
        method: 'onchain',
        chainId: 56,
        destinationChainId: 56,
        destinationHash: null,
        error,
    };
}

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let root: Root;
let queryClient: QueryClient;

/** Renders `useHook` and returns a getter of its latest result. */
async function renderHook<T>(useHook: () => T) {
    const result: { current: T | null } = { current: null };
    function Harness() {
        result.current = useHook();
        return null;
    }
    await act(async () => {
        root.render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                createElement(Suspense, { fallback: null }, createElement(Harness)),
            ),
        );
    });
    return () => result.current!;
}

/** Lets the account query and the Safe queries that depend on it settle. */
async function flush() {
    for (let i = 0; i < 5; i += 1) {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    }
}

describe('Cards hooks', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        notifyManager.setNotifyFunction((callback) => act(callback));
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
        notifyManager.setNotifyFunction((callback) => callback());
    });

    beforeEach(() => {
        i18n.loadAndActivate({ locale: 'en', messages: {} });
        vi.clearAllMocks();
        mocks.withPinCodeCheck
            .mockReset()
            .mockImplementation((callback: (hash?: string) => Promise<unknown>) => callback(undefined));
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        root = createRoot(document.createElement('div'));
        vi.mocked(api.getRenaissAccount).mockResolvedValue(READY_ACCOUNT);
        vi.mocked(api.getRenaissFunding).mockResolvedValue(FUNDING);
        vi.mocked(api.getRenaissOwnedCards).mockResolvedValue({
            cards: [
                { tokenId: '1', name: 'Zubat', buybackBaseValueInUsd: '900' },
                { tokenId: '2', name: 'Abra', buybackBaseValueInUsd: '5000' },
            ],
            pagination: { hasMore: false },
        });
        vi.mocked(api.getBuybackOffers).mockResolvedValue({
            offers: [offer('3', 'Onix', '100')],
            pagination: { hasMore: false },
        });
        // The fixture offers have no image, so the collection asks for their card detail.
        vi.mocked(api.getRenaissCard).mockRejectedValue(new Error('no detail'));
    });

    afterEach(() => {
        act(() => root.unmount());
    });

    it('useCardsPortfolioValue sums cash, owned cards and offers', async () => {
        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, hasAccount: true, isValuePartial: false });
        expect(result().cash?.toFixed()).toBe('10');
        expect(result().cardsValue.toFixed()).toBe('60');
        expect(result().portfolio?.toFixed()).toBe('70');
        expect(api.getRenaissFunding).toHaveBeenCalledWith(SAFE);
    });

    it('useCardsPortfolioValue keeps cash and owned cards when the offers fail', async () => {
        vi.mocked(api.getBuybackOffers).mockRejectedValue(new Error('OFFER_QUERY_FAILED'));

        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, isCardsError: true, isValuePartial: true });
        expect(result().cardsValue.toFixed()).toBe('59');
        expect(result().portfolio?.toFixed()).toBe('69');
    });

    it('useCardsPortfolioValue keeps the cash when both card lists fail', async () => {
        vi.mocked(api.getRenaissOwnedCards).mockRejectedValue(new Error('down'));
        vi.mocked(api.getBuybackOffers).mockRejectedValue(new Error('down'));

        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, isCardsError: true });
        expect(result().portfolio?.toFixed()).toBe('10');
    });

    it('useCardsPortfolioValue has no portfolio when funding fails', async () => {
        vi.mocked(api.getRenaissFunding).mockRejectedValue(new Error('down'));

        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, isCardsError: false, cash: null, portfolio: null });
    });

    it('useCardsPortfolioValue and useCardsCollection stay loading while a Safe query is paused', async () => {
        // The account is cached; the Safe queries start offline, so they sit pending + paused
        // (`isLoading` false), like a failed fetch whose retry waits for the tab to be focused.
        queryClient.setQueryData(getRenaissAccountQueryOptions().queryKey, READY_ACCOUNT);
        onlineManager.setOnline(false);
        try {
            const value = await renderHook(useCardsPortfolioValue);
            await flush();
            expect(queryClient.getQueryState(CARDS_QUERY_KEYS.offers(SAFE))?.fetchStatus).toBe('paused');
            expect(value()).toMatchObject({ isLoading: true, portfolio: null });

            const collection = await renderHook(useCardsCollection);
            await flush();
            expect(collection()).toMatchObject({ isLoading: true, isError: false, items: [] });
        } finally {
            onlineManager.setOnline(true);
        }
    });

    it('useCardsCollection reports an error when the offers fail', async () => {
        vi.mocked(api.getBuybackOffers).mockRejectedValue(new Error('OFFER_QUERY_FAILED'));

        const result = await renderHook(useCardsCollection);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, isError: true });
    });

    it('useCardsPortfolioValue reads 0 without a Renaiss account and skips the Safe queries', async () => {
        const { FireflyApiError } = await import('@dimensiondev/utils/error');
        vi.mocked(api.getRenaissAccount).mockRejectedValue(new FireflyApiError('no account', 2704));

        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, hasAccount: false });
        expect(result().portfolio?.toFixed()).toBe('0');
        expect(api.getRenaissFunding).not.toHaveBeenCalled();
    });

    it('useCardsPortfolioValue treats the empty code-0 account as no account', async () => {
        vi.mocked(api.getRenaissAccount).mockResolvedValue({
            ...READY_ACCOUNT,
            ready: false,
            onboarded: false,
            ownerWalletAddress: null,
            depositAddress: null,
            fireflyWalletAddress: null,
            permit2Approved: false,
        });

        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, hasAccount: false });
        expect(result().portfolio?.toFixed()).toBe('0');
        expect(api.getRenaissFunding).not.toHaveBeenCalled();
    });

    it('useCardsPortfolioValue counts a hosted EOA whose setup is not finished', async () => {
        vi.mocked(api.getRenaissAccount).mockResolvedValue({ ...READY_ACCOUNT, ready: false, permit2Approved: false });

        const result = await renderHook(useCardsPortfolioValue);
        await flush();

        expect(result()).toMatchObject({ isLoading: false, hasAccount: true });
        expect(result().cash?.toFixed()).toBe('10');
    });

    it('useCardsCollection lists offers first, then owned cards by BBBV', async () => {
        const result = await renderHook(useCardsCollection);
        await flush();

        expect(result().items.map((item) => item.card.name)).toEqual(['Onix', 'Abra', 'Zubat']);
        expect(result()).toMatchObject({ isLoading: false, isError: false, hasNextPage: false });
    });

    it('useCardsCollection fills v2 offers without card fields from the card detail', async () => {
        const bare = offer('3', 'Onix', '100', { cardName: undefined, setName: undefined, frontImageUrl: undefined });
        vi.mocked(api.getBuybackOffers).mockResolvedValue({ offers: [bare], pagination: { hasMore: false } });
        let resolveDetail: (value: Awaited<ReturnType<typeof api.getRenaissCard>>) => void = () => {};
        vi.mocked(api.getRenaissCard).mockReturnValue(
            new Promise((resolve) => {
                resolveDetail = resolve;
            }),
        );

        const result = await renderHook(useCardsCollection);
        await flush();

        expect(api.getRenaissCard).toHaveBeenCalledTimes(1);
        expect(api.getRenaissCard).toHaveBeenCalledWith('3');
        expect(result().pendingTokenIds).toEqual(new Set(['3']));
        expect(result().items[0]?.card.name).toBeNull();

        await act(async () => {
            resolveDetail({
                collectible: {
                    name: '#3 Onix',
                    setName: 'Base',
                    cardNumber: '3',
                    frontImageUrl: 'https://example.com/3.png',
                    backImageUrl: null,
                },
                pricing: null,
                activities: null,
            } as unknown as Awaited<ReturnType<typeof api.getRenaissCard>>);
        });
        await flush();

        expect(result().pendingTokenIds.size).toBe(0);
        expect(result().items[0]?.card).toMatchObject({
            tokenId: '3',
            name: '#3 Onix',
            setName: 'Base',
            frontImageUrl: 'https://example.com/3.png',
            buybackBaseValueInUsd: '100',
        });
    });

    it('useCardsCollection does not fetch the detail of offers that carry the card fields', async () => {
        vi.mocked(api.getBuybackOffers).mockResolvedValue({
            offers: [offer('3', 'Onix', '100', { frontImageUrl: 'https://example.com/3.png' })],
            pagination: { hasMore: false },
        });

        const result = await renderHook(useCardsCollection);
        await flush();

        expect(api.getRenaissCard).not.toHaveBeenCalled();
        expect(result().pendingTokenIds.size).toBe(0);
    });

    it('useCardsHistory keeps the shown types, deduped by row key', async () => {
        const row = { user: SAFE, timestamp: '1', txHash: '0x1', ordinal: null };
        vi.mocked(api.getRenaissActivities).mockResolvedValue({
            activities: [
                { ...row, type: 'gacha-v3-pull' },
                { ...row, type: 'gacha-v3-pull' },
                { ...row, type: 'buy' },
                { ...row, type: 'buyback', nftTokenId: '11' },
                // One release transaction settles several cards: a row per card, told apart by the card id.
                { ...row, type: 'gacha-v3-release-token', nftTokenId: '12' },
                { ...row, type: 'gacha-v3-release-token', nftTokenId: '13' },
            ],
            nextCursor: null,
        });

        const result = await renderHook(useCardsHistory);
        await flush();

        expect(result().data.map((activity) => activity.type)).toEqual([
            'gacha-v3-pull',
            'buyback',
            'gacha-v3-release-token',
            'gacha-v3-release-token',
        ]);
        expect(api.getRenaissActivities).toHaveBeenCalledWith(SAFE, { limit: 20, cursor: null });
    });

    it('useAcceptCardsBuyback sells a fresh offer and notifies', async () => {
        vi.mocked(api.submitBuyback).mockResolvedValue({ totalAmountInUsdt: '17000000000000000000', txHash: '0xtx' });
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();

        let sold: unknown;
        await act(async () => {
            sold = await result().accept(offer('3', 'Onix', '100'));
        });

        expect(sold).toEqual({ totalAmountInUsdt: '17000000000000000000', txHash: '0xtx' });
        expect(api.submitBuyback).toHaveBeenCalledWith(
            {
                cardPackId: 'pack',
                buybackAuth: { buybackIds: ['3'], token: '0xusdt', amount: '1' },
            },
            undefined,
        );
        expect(mocks.withPinCodeCheck).toHaveBeenCalledTimes(1);
        expect(enqueueSuccessMessage).toHaveBeenCalledWith('Sold for $17');
        expect(notifyCardsWalletChanged).toHaveBeenCalledWith({ kind: 'buyback', hash: '0xtx' });
    });

    it('useAcceptCardsBuyback sends the payment PIN hash when the user has a PIN', async () => {
        mocks.withPinCodeCheck.mockImplementation((callback: (hash?: string) => Promise<unknown>) =>
            callback('0xpinhash'),
        );
        vi.mocked(api.submitBuyback).mockResolvedValue({ totalAmountInUsdt: '1', txHash: '0xtx' });
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();

        await act(async () => {
            await result().accept(offer('3', 'Onix', '100'));
        });

        expect(api.submitBuyback).toHaveBeenCalledWith(expect.objectContaining({ cardPackId: 'pack' }), '0xpinhash');
    });

    it('useAcceptCardsBuyback sells nothing and stays quiet when the PIN prompt is cancelled', async () => {
        mocks.withPinCodeCheck.mockRejectedValue(new UserRejectionError('Pin code entry was cancelled'));
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();

        let sold: unknown;
        await act(async () => {
            sold = await result().accept(offer('3', 'Onix', '100'));
        });

        expect(sold).toBeNull();
        expect(api.submitBuyback).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).not.toHaveBeenCalled();
        expect(notifyCardsWalletChanged).not.toHaveBeenCalled();
    });

    it('useAcceptCardsBuyback reports an offer that is gone as expired', async () => {
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();

        let sold: unknown;
        await act(async () => {
            sold = await result().accept(offer('9', 'Gone', '100'));
        });

        expect(sold).toBeNull();
        expect(api.submitBuyback).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).toHaveBeenCalledWith('Buy back offer has expired.');
    });

    it('useAcceptCardsBuyback reads the offer again after the PIN prompt, right before submitting', async () => {
        mocks.withPinCodeCheck.mockImplementation((callback: (hash?: string) => Promise<unknown>) =>
            callback('0xpinhash'),
        );
        vi.mocked(api.submitBuyback).mockResolvedValue({ totalAmountInUsdt: '1', txHash: '0xtx' });
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();
        vi.mocked(api.getBuybackOffers).mockClear();

        await act(async () => {
            await result().accept(offer('3', 'Onix', '100'));
        });

        expect(mocks.withPinCodeCheck.mock.invocationCallOrder[0]).toBeLessThan(
            vi.mocked(api.getBuybackOffers).mock.invocationCallOrder[0]!,
        );
    });

    it('useAcceptCardsBuyback reads a submit the backend refuses as invalid as a changed price', async () => {
        vi.mocked(api.submitBuyback).mockRejectedValue(new RenaissApiError('Invalid Parameter', 1001));
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();

        let sold: unknown;
        await act(async () => {
            sold = await result().accept(offer('3', 'Onix', '100'));
        });

        expect(sold).toBeNull();
        expect(enqueueErrorMessage).toHaveBeenCalledWith('The buyback price has changed. Please check the new offer.');
    });

    it('useAcceptCardsBuyback does not sell at a price tier the user has not seen', async () => {
        vi.mocked(api.getBuybackOffers).mockResolvedValue({
            offers: [offer('9', 'Gone', '100', { buybackAmountInUsdt: '16000000000000000000' })],
            pagination: undefined,
        });
        const result = await renderHook(useAcceptCardsBuyback);
        await flush();

        let sold: unknown;
        await act(async () => {
            sold = await result().accept(offer('9', 'Gone', '100'));
        });

        expect(sold).toBeNull();
        expect(api.submitBuyback).not.toHaveBeenCalled();
        expect(enqueueErrorMessage).toHaveBeenCalledWith('The buyback price has changed. Please check the new offer.');
    });

    it('useCardsWithdraw submits base units, polls and notifies on success', async () => {
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus).mockResolvedValue(transferStatus('success'));
        const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
        const result = await renderHook(() => useCardsWithdraw({ kind: 'transfer' }));
        await flush();

        let status: unknown;
        await act(async () => {
            status = await result().mutateAsync({ usd: '12.34', toAddress: ME });
        });

        expect(api.submitRenaissWithdraw).toHaveBeenCalledWith(
            { amount: '12340000000000000000', toAddress: ME, idempotencyKey: expect.any(String) },
            undefined,
        );
        expect(mocks.withPinCodeCheck).toHaveBeenCalledTimes(1);
        expect(status).toMatchObject({ status: 'success' });
        expect(notifyCardsWalletChanged).toHaveBeenCalledWith({ kind: 'transfer', hash: '0xhash' });
        // FW-8377: the wallet total reads the Tokens side from this list.
        expect(invalidate).toHaveBeenCalledWith({ queryKey: ['multi-chain-token'] });
    });

    it('useCardsWithdraw polls the session until it carries the hash, then the chain status', async () => {
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession)
            .mockResolvedValueOnce({ sessionId: 's1', status: 'funding_gas' })
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
            .mockResolvedValueOnce({ sessionId: 's1', status: 'submission_unknown' })
            .mockResolvedValue({ sessionId: 's1', status: 'submitted', hash: '0xhash' });
        vi.mocked(api.getRenaissWithdrawStatus).mockResolvedValue(transferStatus('success'));
        const result = await renderHook(() => useCardsWithdraw());
        await flush();

        await act(async () => {
            await result().mutateAsync({ usd: '1', toAddress: ME });
        });

        expect(api.getRenaissWithdrawSession).toHaveBeenCalledTimes(4);
        expect(api.getRenaissWithdrawSession).toHaveBeenCalledWith('s1');
        expect(api.getRenaissWithdrawStatus).toHaveBeenCalledWith('0xhash', undefined);
    });

    it('useCardsWithdraw sends a lost POST again under the same idempotency key', async () => {
        vi.mocked(api.submitRenaissWithdraw)
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
            .mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus).mockResolvedValue(transferStatus('success'));
        const result = await renderHook(() => useCardsWithdraw());
        await flush();

        await act(async () => {
            await result().mutateAsync({ usd: '1', toAddress: ME });
        });

        const keys = vi.mocked(api.submitRenaissWithdraw).mock.calls.map(([request]) => request.idempotencyKey);
        expect(keys).toHaveLength(2);
        expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
        expect(keys[1]).toBe(keys[0]);
    });

    it('useCardsWithdraw rejects a session the backend gave up on', async () => {
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'failed',
            errorType: 'insufficient_gas',
        });
        const result = await renderHook(() => useCardsWithdraw());
        await flush();

        await expect(act(() => result().mutateAsync({ usd: '1', toAddress: ME }))).rejects.toThrow(
            'Withdrawal failed: insufficient_gas',
        );
        expect(api.getRenaissWithdrawStatus).not.toHaveBeenCalled();
        expect(notifyCardsWalletChanged).not.toHaveBeenCalled();
    });

    it('useCardsWithdraw sends the payment PIN hash once, then polls without asking again', async () => {
        mocks.withPinCodeCheck.mockImplementation((callback: (hash?: string) => Promise<unknown>) =>
            callback('0xpinhash'),
        );
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus)
            .mockResolvedValueOnce(transferStatus('pending'))
            .mockResolvedValue(transferStatus('success'));
        const result = await renderHook(() => useCardsWithdraw());
        await flush();

        await act(async () => {
            await result().mutateAsync({ usd: '1', toAddress: ME });
        });

        expect(api.submitRenaissWithdraw).toHaveBeenCalledWith(
            { amount: '1000000000000000000', toAddress: ME, idempotencyKey: expect.any(String) },
            '0xpinhash',
        );
        expect(mocks.withPinCodeCheck).toHaveBeenCalledTimes(1);
    });

    it('useCardsWithdraw sends the destination and returns the quote minimum as received', async () => {
        vi.mocked(api.prepareRenaissWithdraw).mockResolvedValue({
            method: 'relay_safe_exec',
            quote: {
                toTokenAmount: '12200000',
                minReceiveAmount: '12100000',
                toToken: { tokenSymbol: 'USDC', decimal: 6 },
            },
        });
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus).mockResolvedValue({
            ...transferStatus('success'),
            method: 'relay',
            destinationChainId: 42161,
            destinationHash: '0xarb',
        });
        const result = await renderHook(() => useCardsWithdraw({ kind: 'transfer' }));
        await flush();

        let status: unknown;
        await act(async () => {
            status = await result().mutateAsync({
                usd: '12.34',
                toAddress: ME,
                destination: { chainId: 42161, tokenAddress: ARB_USDC, decimals: 6 },
            });
        });

        expect(api.submitRenaissWithdraw).toHaveBeenCalledWith(
            {
                amount: '12340000000000000000',
                toAddress: ME,
                tokenAddress: ARB_USDC,
                chainId: 42161,
                idempotencyKey: expect.any(String),
            },
            undefined,
        );
        // The prepare quote bounds the delivery; the session never reports an amount.
        expect(api.prepareRenaissWithdraw).toHaveBeenCalledWith({
            amount: '12340000000000000000',
            toAddress: ME,
            tokenAddress: ARB_USDC,
            chainId: 42161,
        });
        expect(status).toMatchObject({ status: 'success', method: 'relay', received: '12.1' });
        expect(notifyCardsWalletChanged).toHaveBeenCalledWith({ kind: 'transfer', hash: '0xhash' });
    });

    it('useCardsWithdraw keeps polling a cross-chain onchain success until Relay reports it', async () => {
        vi.mocked(api.prepareRenaissWithdraw).mockResolvedValue({ method: 'relay_safe_exec', quote: null });
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus)
            .mockResolvedValueOnce(transferStatus('success'))
            .mockResolvedValueOnce({ ...transferStatus('pending'), method: 'relay' })
            .mockResolvedValueOnce({ ...transferStatus('success'), method: 'relay', destinationHash: '0xarb' });
        const result = await renderHook(() => useCardsWithdraw({ kind: 'transfer' }));
        await flush();

        let status: unknown;
        await act(async () => {
            status = await result().mutateAsync({
                usd: '5',
                toAddress: ME,
                destination: { chainId: 42161, tokenAddress: ARB_USDC, decimals: 6 },
            });
        });

        expect(api.getRenaissWithdrawStatus).toHaveBeenCalledTimes(3);
        expect(status).toMatchObject({ status: 'success', method: 'relay', destinationHash: '0xarb' });
        expect(status).not.toHaveProperty('received');
    });

    it('useCardsWithdraw takes an onchain success at once without a cross-chain destination', async () => {
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus).mockResolvedValue(transferStatus('success'));
        const result = await renderHook(() => useCardsWithdraw({ kind: 'transfer' }));
        await flush();

        await act(async () => {
            await result().mutateAsync({
                usd: '5',
                toAddress: ME,
                destination: { chainId: 56, tokenAddress: BSC_USDT, decimals: 18 },
            });
        });

        expect(api.getRenaissWithdrawStatus).toHaveBeenCalledTimes(1);
    });

    it('useCardsWithdraw rejects a fail status and never withdraws to the Safe', async () => {
        vi.mocked(api.submitRenaissWithdraw).mockResolvedValue({ sessionId: 's1', status: 'pending' });
        vi.mocked(api.getRenaissWithdrawSession).mockResolvedValue({
            sessionId: 's1',
            status: 'submitted',
            hash: '0xhash',
        });
        vi.mocked(api.getRenaissWithdrawStatus).mockResolvedValue(transferStatus('fail', 'reverted'));
        const result = await renderHook(() => useCardsWithdraw());
        await flush();

        await act(async () => {
            await expect(result().mutateAsync({ usd: '1', toAddress: ME })).rejects.toBeInstanceOf(
                RenaissTransferFailedError,
            );
            await expect(result().mutateAsync({ usd: '1', toAddress: SAFE })).rejects.toThrow();
        });
        expect(api.submitRenaissWithdraw).toHaveBeenCalledTimes(1);
        expect(notifyCardsWalletChanged).not.toHaveBeenCalled();
    });

    it('useCardsDeposit prepares the BSC USDT, broadcasts through free gas and polls the deposit', async () => {
        vi.mocked(api.prepareRenaissDeposit).mockResolvedValue({
            method: 'erc20_transfer',
            transaction: { to: BSC_USDT, data: '0xa9059cbb', chainId: 56 },
        });
        vi.mocked(api.getRenaissDepositStatus).mockResolvedValue(transferStatus('success'));
        mocks.tryFreeGasTransaction.mockResolvedValue({ type: 'free-gas', hash: '0xhash' });
        const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
        const result = await renderHook(() => useCardsDeposit());
        await flush();

        let status: unknown;
        await act(async () => {
            status = await result().mutateAsync({
                amount: '5',
                token: { chainId: 56, address: BSC_USDT, decimals: 18, symbol: 'USDT', price: 1 },
            });
        });

        expect(api.createRenaissAccount).not.toHaveBeenCalled();
        // FW-8377: the wallet total reads the Tokens side from this list.
        expect(invalidate).toHaveBeenCalledWith({ queryKey: ['multi-chain-token'] });
        expect(api.prepareRenaissDeposit).toHaveBeenCalledWith({
            amount: '5000000000000000000',
            fromAddress: ME,
            tokenAddress: BSC_USDT,
            chainId: 56,
        });
        expect(mocks.tryFreeGasTransaction).toHaveBeenCalledTimes(1);
        expect(mocks.tryFreeGasTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ chainId: 56, txType: FreeGasTxType.TokenTransfer }),
        );
        expect(mocks.sendTransaction).not.toHaveBeenCalled();
        expect(api.getRenaissDepositStatus).toHaveBeenCalledWith('0xhash', 56);
        expect(status).toMatchObject({ status: 'success' });
        expect(captureWalletTelemetryEvent).toHaveBeenCalledWith(WalletTelemetryEventId.CARDS_DEPOSIT_SUCCESS, {
            amount_usd: '5.00',
        });
        expect(notifyCardsWalletChanged).toHaveBeenCalledWith({ kind: 'transfer', hash: '0xhash' });
    });

    it('useCardsDeposit swaps another EVM token through Relay: its decimals, approve then tx, status on its chain', async () => {
        vi.mocked(api.prepareRenaissDeposit).mockResolvedValue({
            method: 'relay',
            quote: { toTokenAmount: '2490000000000000000', minReceiveAmount: '2480000000000000000' },
            approveTransaction: { to: POLYGON_USDC, data: '0x095ea7b3', chainId: 137 },
            transaction: { to: '0xrelay', data: '0xswap', chainId: 137 },
        });
        vi.mocked(api.getRenaissDepositStatus).mockResolvedValue(transferStatus('success'));
        mocks.tryFreeGasTransaction
            .mockResolvedValueOnce({ type: 'free-gas', hash: '0xapprove' })
            .mockResolvedValueOnce({ type: 'free-gas', hash: '0xdeposit' });
        mocks.waitForTransactionReceipt.mockResolvedValue({ status: 'success' });
        const result = await renderHook(() => useCardsDeposit());
        await flush();

        await act(async () => {
            await result().mutateAsync({
                amount: '2.5',
                token: { chainId: 137, address: POLYGON_USDC, decimals: 6, symbol: 'USDC' },
            });
        });

        expect(api.prepareRenaissDeposit).toHaveBeenCalledWith({
            amount: '2500000',
            fromAddress: ME,
            tokenAddress: POLYGON_USDC,
            chainId: 137,
        });
        expect(mocks.tryFreeGasTransaction.mock.calls.map(([params]) => params)).toEqual([
            expect.objectContaining({
                chainId: 137,
                to: POLYGON_USDC,
                data: '0x095ea7b3',
                txType: FreeGasTxType.TokenApprove,
            }),
            expect.objectContaining({
                chainId: 137,
                to: '0xrelay',
                data: '0xswap',
                txType: FreeGasTxType.TokenTransfer,
            }),
        ]);
        expect(mocks.waitForTransactionReceipt).toHaveBeenCalledWith({}, { hash: '0xapprove', chainId: 137 });
        expect(api.getRenaissDepositStatus).toHaveBeenCalledWith('0xdeposit', 137);
        // No price: the telemetry leaves the USD amount out.
        expect(captureWalletTelemetryEvent).toHaveBeenCalledWith(WalletTelemetryEventId.CARDS_DEPOSIT_SUCCESS, {
            amount_usd: undefined,
        });
        expect(notifyCardsWalletChanged).toHaveBeenCalledWith({ kind: 'transfer', hash: '0xdeposit' });
    });
});
