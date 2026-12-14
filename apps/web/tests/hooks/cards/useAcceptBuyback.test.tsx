/// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FireflyApiDataError } from '#/constants/error.js';
import { useAcceptBuyback } from '#/hooks/cards/useAcceptBuyback.js';
import type { BuybackOffer } from '@dimensiondev/renaiss/types';
import { PinCodeCancelledError } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';
import { EventId } from '#/providers/types/Telemetry.js';

import { createQueryClientWrapper, createTestQueryClient } from '@tests/fixtures/queryClient.js';

const mocks = vi.hoisted(() => ({
    getOffers: vi.fn(),
    submit: vi.fn(),
    enqueueError: vi.fn(),
    capture: vi.fn(),
    pinHash: vi.fn(),
}));

vi.mock('#/providers/firefly/cards/getBuybackOffers.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/cards/getBuybackOffers.js')>()),
    getBuybackOffers: mocks.getOffers,
}));
vi.mock('#/providers/firefly/cards/submitBuyback.js', () => ({ submitBuyback: mocks.submit }));
vi.mock('#/providers/firefly/cards/requestWalletPinCodeHash.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/cards/requestWalletPinCodeHash.js')>()),
    requestWalletPinCodeHash: mocks.pinHash,
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: mocks.enqueueError }));
vi.mock('#/providers/telemetry/captureCardsEvent.js', () => ({ captureCardsEvent: mocks.capture }));

function offer(tokenId: string, overrides?: Partial<BuybackOffer>): BuybackOffer {
    return {
        packId: 'pack-uuid',
        vendingMachineAddress: '0x2',
        buybackAuthorization: { buybackIds: ['b1'], token: '0xusdt', amount: '1' },
        buybackAmountInUsdt: '17000000000000000000',
        buybackBaseValueInUsd: '2000',
        expiresAt: null,
        tokenId,
        checkoutId: `c-${tokenId}`,
        settlementId: null,
        cardName: 'Card',
        setName: null,
        cardNumber: null,
        tier: 'B',
        frontImageUrl: null,
        ...overrides,
    };
}

function setup(accountAddress: string | null = '0xsafe') {
    const client = createTestQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const view = renderHook(() => useAcceptBuyback({ accountAddress }), { wrapper: createQueryClientWrapper(client) });
    return { ...view, invalidate };
}

const RESPONSE = { totalAmountInUsdt: '17000000000000000000', txHash: '0xtx' };

beforeEach(() => {
    vi.clearAllMocks();
    mocks.submit.mockResolvedValue(RESPONSE);
    mocks.pinHash.mockResolvedValue(null);
});

afterEach(() => vi.restoreAllMocks());

describe('useAcceptBuyback', () => {
    test('submits the freshest authorization of the first 20 offers and refreshes the Cards queries', async () => {
        const fresh = offer('1', { buybackAuthorization: { buybackIds: ['b2'], token: '0xusdt', amount: '2' } });
        mocks.getOffers.mockResolvedValue({ offers: [offer('9'), fresh] });
        const onSuccess = vi.fn();
        const { result, invalidate } = setup();

        let response: unknown;
        await act(async () => {
            response = await result.current.accept(offer('1'), { onSuccess });
        });

        expect(response).toEqual(RESPONSE);
        expect(mocks.getOffers).toHaveBeenCalledWith('0xsafe', { limit: 20, offset: 0 });
        expect(mocks.submit).toHaveBeenCalledWith(
            { cardPackId: 'pack-uuid', buybackAuth: fresh.buybackAuthorization },
            undefined,
        );
        expect(onSuccess).toHaveBeenCalledWith(RESPONSE);
        expect(mocks.capture).toHaveBeenCalledTimes(1);
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_BUYBACK_ACCEPT, { token_id: '1' });
        const keys = invalidate.mock.calls.map(([filters]) => JSON.stringify(filters?.queryKey));
        for (const key of [
            CARDS_QUERY_KEYS.offers('0xsafe'),
            CARDS_QUERY_KEYS.myCards('0xsafe'),
            CARDS_QUERY_KEYS.funding('0xsafe'),
            CARDS_QUERY_KEYS.activities('0xsafe'),
        ]) {
            expect(keys).toContain(JSON.stringify(key));
        }
        expect(result.current.acceptingKey).toBeNull();
    });

    test('submits with the payment PIN hash the wallet answers, and retries once when the backend still wants one', async () => {
        mocks.getOffers.mockResolvedValue({ offers: [offer('1')] });
        mocks.pinHash.mockResolvedValueOnce(null).mockResolvedValueOnce('md5');
        mocks.submit
            .mockRejectedValueOnce(new FireflyApiDataError('privy_code_hash required', 2653, undefined, 401))
            .mockResolvedValueOnce(RESPONSE);
        const { result } = setup();

        let response: unknown;
        await act(async () => {
            response = await result.current.accept(offer('1'));
        });

        expect(response).toEqual(RESPONSE);
        expect(mocks.pinHash).toHaveBeenNthCalledWith(2, { forceRequired: true });
        expect(mocks.submit).toHaveBeenCalledTimes(2);
        expect(mocks.submit).toHaveBeenLastCalledWith(expect.anything(), 'md5');
        expect(mocks.enqueueError).not.toHaveBeenCalled();
    });

    test('a closed PIN prompt sells nothing and shows no error', async () => {
        mocks.getOffers.mockResolvedValue({ offers: [offer('1')] });
        mocks.pinHash.mockRejectedValue(new PinCodeCancelledError());
        const { result } = setup();

        let response: unknown;
        await act(async () => {
            response = await result.current.accept(offer('1'));
        });

        expect(response).toBeNull();
        expect(mocks.submit).not.toHaveBeenCalled();
        expect(mocks.enqueueError).not.toHaveBeenCalled();
        expect(result.current.error).toBeNull();
        expect(result.current.acceptingKey).toBeNull();
    });

    test('an expired or vanished offer is not submitted', async () => {
        const { result } = setup();

        await act(() => result.current.accept(offer('1', { expiresAt: '2020-01-01T00:00:00Z' })));
        expect(mocks.getOffers).not.toHaveBeenCalled();

        mocks.getOffers.mockResolvedValue({ offers: [] });
        await act(() => result.current.accept(offer('1')));

        expect(mocks.submit).not.toHaveBeenCalled();
        expect(mocks.enqueueError).toHaveBeenCalledTimes(2);
        expect(mocks.enqueueError).toHaveBeenCalledWith('Buy back offer has expired.', expect.anything());
        expect(mocks.capture).not.toHaveBeenCalled();
    });

    test('reads the offer again after the PIN prompt, right before submitting', async () => {
        mocks.getOffers.mockResolvedValue({ offers: [offer('1')] });
        mocks.pinHash.mockResolvedValue('md5');
        const { result } = setup();

        await act(() => result.current.accept(offer('1')));

        expect(mocks.pinHash.mock.invocationCallOrder[0]).toBeLessThan(mocks.getOffers.mock.invocationCallOrder[0]!);
        expect(mocks.submit).toHaveBeenCalledWith(expect.anything(), 'md5');
    });

    test('a submit the backend refuses as invalid (the tier moved on) reads as a changed price', async () => {
        mocks.getOffers.mockResolvedValue({ offers: [offer('1')] });
        mocks.submit.mockRejectedValue(new FireflyApiDataError('Invalid Parameter', 1001, undefined, 400));
        const { result, invalidate } = setup();

        await act(() => result.current.accept(offer('1')));

        expect(mocks.enqueueError).toHaveBeenCalledWith(
            'The buyback price has changed. Please check the new offer.',
            expect.anything(),
        );
        const keys = invalidate.mock.calls.map(([filters]) => JSON.stringify(filters?.queryKey));
        expect(keys).toContain(JSON.stringify(CARDS_QUERY_KEYS.offers('0xsafe')));
    });

    test('a price tier that changed since the offer was shown is not submitted', async () => {
        const { result } = setup();
        mocks.getOffers.mockResolvedValue({ offers: [offer('1', { buybackAmountInUsdt: '16000000000000000000' })] });

        await act(() => result.current.accept(offer('1')));

        expect(mocks.submit).not.toHaveBeenCalled();
        expect(mocks.enqueueError).toHaveBeenCalledWith(
            'The buyback price has changed. Please check the new offer.',
            expect.anything(),
        );
    });

    test('maps backend errors to localized messages instead of the raw text', async () => {
        mocks.getOffers.mockResolvedValue({ offers: [offer('1')] });
        mocks.submit.mockRejectedValueOnce(
            new FireflyApiDataError('Unknown exception', 2697, { code: 'RATE_LIMITED' }),
        );
        const { result } = setup();

        await act(() => result.current.accept(offer('1')));

        expect(mocks.enqueueError).toHaveBeenCalledWith(
            'Too many requests. Please wait a moment and try again.',
            expect.objectContaining({ error: expect.any(FireflyApiDataError) }),
        );
        expect(result.current.error).toBeInstanceOf(FireflyApiDataError);

        mocks.submit.mockRejectedValueOnce(new FireflyApiDataError('gone', 2697, { code: 'ACTIVE_ASK_NOT_FOUND' }));
        await act(() => result.current.accept(offer('1')));
        expect(mocks.enqueueError).toHaveBeenLastCalledWith('Buy back offer has expired.', expect.anything());
        expect(mocks.capture).not.toHaveBeenCalled();
    });

    test('exposes the offer being accepted and ignores a second accept meanwhile', async () => {
        let resolve: (value: typeof RESPONSE) => void = () => {};
        mocks.getOffers.mockResolvedValue({ offers: [offer('1')] });
        mocks.submit.mockImplementation(() => new Promise((r) => (resolve = r)));
        const { result } = setup();

        let first: Promise<unknown> = Promise.resolve();
        await act(async () => {
            first = result.current.accept(offer('1'));
            await result.current.accept(offer('1'));
        });
        expect(result.current.acceptingKey).toBe('c-1');

        await act(async () => {
            resolve(RESPONSE);
            await first;
        });
        expect(mocks.submit).toHaveBeenCalledTimes(1);
        expect(result.current.acceptingKey).toBeNull();
    });
});
