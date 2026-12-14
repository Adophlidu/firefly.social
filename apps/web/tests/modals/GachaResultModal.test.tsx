/// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { FireflyApiDataError } from '#/constants/error.js';
import {
    GACHA_OFFER_POLL_INTERVAL,
    GACHA_OFFER_POLL_TIMEOUT,
    GachaResultModal,
} from '#/modals/GachaResultModal/GachaResultModal.js';
import { type GachaResultModalCloseResult, GachaResultModalRef } from '#/modals/GachaResultModal/refs.js';
import type { BuybackOffer, CardPack, GachaPullDraw } from '@dimensiondev/renaiss/types';
import { EventId } from '#/providers/types/Telemetry.js';

import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

const mocks = vi.hoisted(() => ({
    offers: [] as BuybackOffer[],
    refetch: vi.fn(),
    getOffers: vi.fn(),
    submitBuyback: vi.fn(),
    openSuccess: vi.fn(),
    enqueueError: vi.fn(),
    enqueueSuccess: vi.fn(),
    capture: vi.fn(),
}));

// SVG assets resolve to data URLs under Vitest; stub the components that render them.
vi.mock('@dimensiondev/ui/CloseButton', () => ({
    CloseButton: ({ onClick }: { onClick: () => void }) => (
        <button type="button" aria-label="Close" onClick={onClick} />
    ),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => <span role="status" /> }));
vi.mock('@dimensiondev/assets/share.svg', () => ({ default: () => null }));
vi.mock('#/components/Cards/shared/BbbvInfoIcon.js', () => ({ BbbvInfoIcon: () => null }));
vi.mock('#/components/Cards/shared/CardImage.js', () => ({
    CardImage: ({ alt }: { alt: string }) => <img alt={alt} />,
}));
vi.mock('#/hooks/useShareUrl.js', () => ({ useShareUrl: (url: string) => url }));
vi.mock('#/hooks/useCopyText.js', () => ({ useCopyText: () => [false, vi.fn()] }));

vi.mock('#/hooks/cards/useBuybackOffers.js', () => ({
    useBuybackOffers: () => ({ offers: mocks.offers, refetch: mocks.refetch, isFetching: false }),
}));
vi.mock('#/providers/firefly/cards/getBuybackOffers.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/cards/getBuybackOffers.js')>()),
    getBuybackOffers: mocks.getOffers,
}));
vi.mock('#/providers/firefly/cards/submitBuyback.js', () => ({ submitBuyback: mocks.submitBuyback }));
vi.mock('#/controllers/openGachaBuybackSuccessModal.js', () => ({
    openAndWaitForCloseGachaBuybackSuccessModal: mocks.openSuccess,
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueErrorMessage: mocks.enqueueError,
    enqueueSuccessMessage: mocks.enqueueSuccess,
}));
vi.mock('#/providers/telemetry/captureCardsEvent.js', () => ({ captureCardsEvent: mocks.capture }));

const PACK: CardPack = {
    id: 'pack-1',
    slug: 'summer',
    name: 'Summer',
    packType: 'v3',
    stage: 'active',
    description: '',
    author: '',
    priceInUsdt: '28000000000000000000',
    expectedValueInUsd: '3000',
    featuredCardFmvInUsd: null,
    packBannerVideoUrl: null,
    gachaMachineVideoUrl: null,
    gachaRippingPackAnimationVideoUrl: null,
    onChainPackId: '0x1',
    vendingMachineAddress: '0x2',
};

function draw(tokenId: string): GachaPullDraw {
    return {
        tokenId,
        checkoutId: `c-${tokenId}`,
        settlementId: null,
        name: `Feraligatr ${tokenId}`,
        cardNumber: null,
        setName: 'PSA 10 Expedition',
        tier: 'B',
        frontImageUrl: null,
        backImageUrl: null,
    };
}

function offer(tokenId: string, overrides?: Partial<BuybackOffer>): BuybackOffer {
    return {
        packId: 'pack-uuid',
        vendingMachineAddress: '0x2',
        buybackAuthorization: { buybackIds: ['b1'], token: '0xusdt', amount: '17000000000000000000' },
        buybackAmountInUsdt: '17000000000000000000',
        buybackBaseValueInUsd: '2000',
        expiresAt: null,
        tokenId,
        checkoutId: `c-${tokenId}`,
        settlementId: null,
        cardName: `Feraligatr ${tokenId}`,
        setName: 'PSA 10 Expedition',
        cardNumber: null,
        tier: 'B',
        frontImageUrl: null,
        ...overrides,
    };
}

function openModal(draws: GachaPullDraw[]) {
    render(<GachaResultModal ref={GachaResultModalRef.register} />, { wrapper: createQueryClientWrapper() });
    let closed: Promise<GachaResultModalCloseResult> = Promise.resolve({ action: 'done' });
    act(() => {
        closed = GachaResultModalRef.openAndWaitForClose({ pack: PACK, quantity: 1, draws, accountAddress: '0xsafe' });
    });
    return closed;
}

beforeEach(() => {
    vi.clearAllMocks();
    // The shared Modal restores the scroll position on close; jsdom does not implement it.
    window.scrollTo = vi.fn();
    mocks.offers = [];
    mocks.refetch.mockImplementation(async () => ({ data: mocks.offers }));
    mocks.getOffers.mockImplementation(async () => ({ offers: mocks.offers }));
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('GachaResultModal', () => {
    test('without an offer shows only Done', async () => {
        const closed = openModal([draw('1')]);

        expect(await screen.findByText('Congratulations!')).toBeTruthy();
        expect(screen.getByText('Feraligatr 1')).toBeTruthy();
        expect(screen.queryByText(/Community Offer/)).toBeNull();
        expect(screen.queryByRole('button', { name: /Accept for/ })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
        await expect(closed).resolves.toEqual({ action: 'done' });
    });

    test('with an offer shows the buyback panel and the Accept button', async () => {
        mocks.offers = [offer('1')];
        openModal([draw('1')]);

        expect(await screen.findByText('85% Community Offer')).toBeTruthy();
        expect(screen.getByText('$20')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Accept for $17' })).toBeTruthy();
    });

    test('accepting sells the card and hands over to the success modal', async () => {
        mocks.offers = [offer('1')];
        mocks.submitBuyback.mockResolvedValue({ totalAmountInUsdt: '17850000000000000000', txHash: '0xtx' });
        mocks.openSuccess.mockResolvedValue({ action: 'ripAgain' });
        const closed = openModal([draw('1')]);

        fireEvent.click(await screen.findByRole('button', { name: 'Accept for $17' }));

        await expect(closed).resolves.toEqual({ action: 'ripAgain' });
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_BUYBACK_ACCEPT, { token_id: '1' });
        expect(mocks.getOffers).toHaveBeenCalledWith('0xsafe', { limit: 20, offset: 0 });
        expect(mocks.submitBuyback).toHaveBeenCalledWith(
            { cardPackId: 'pack-uuid', buybackAuth: mocks.offers[0]?.buybackAuthorization },
            undefined,
        );
        expect(mocks.openSuccess).toHaveBeenCalledWith({
            card: expect.objectContaining({ tokenId: '1' }),
            amountInUsdt: '17850000000000000000',
            packPriceLabel: '$28',
        });
    });

    test('an expired offer is not submitted', async () => {
        mocks.offers = [offer('1', { expiresAt: '2020-01-01T00:00:00Z' })];
        openModal([draw('1')]);

        fireEvent.click(await screen.findByRole('button', { name: 'Accept for $17' }));

        await waitFor(() =>
            expect(mocks.enqueueError).toHaveBeenCalledWith('Buy back offer has expired.', expect.anything()),
        );
        expect(mocks.submitBuyback).not.toHaveBeenCalled();
        expect(mocks.openSuccess).not.toHaveBeenCalled();
    });

    test('an expired error from the backend shows the expired message', async () => {
        mocks.offers = [offer('1')];
        mocks.submitBuyback.mockRejectedValue(
            new FireflyApiDataError('gone', 2697, { code: 'MATCHING_ASK_NOT_FOUND' }),
        );
        openModal([draw('1')]);

        fireEvent.click(await screen.findByRole('button', { name: 'Accept for $17' }));

        await waitFor(() =>
            expect(mocks.enqueueError).toHaveBeenCalledWith('Buy back offer has expired.', expect.anything()),
        );
        expect(mocks.openSuccess).not.toHaveBeenCalled();
    });

    test('pages through several draws', async () => {
        mocks.offers = [offer('2')];
        openModal([draw('1'), draw('2'), draw('3')]);

        expect(await screen.findByText('1/3')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Accept for/ })).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Next card' }));
        expect(screen.getByText('2/3')).toBeTruthy();
        expect(screen.getByText('Feraligatr 2')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Accept for $17' })).toBeTruthy();
    });

    test('polls for a lagging offer and shows it once it arrives', async () => {
        vi.useFakeTimers();
        openModal([draw('1')]);

        expect(screen.getByText('Checking buyback offer…')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Accept for/ })).toBeNull();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(GACHA_OFFER_POLL_INTERVAL);
        });
        expect(mocks.refetch).toHaveBeenCalledTimes(1);

        mocks.offers = [offer('1')];
        cleanup();
        openModal([draw('1')]);
        expect(screen.getByRole('button', { name: 'Accept for $17' })).toBeTruthy();
        expect(screen.queryByText('Checking buyback offer…')).toBeNull();

        const calls = mocks.refetch.mock.calls.length;
        await act(async () => {
            await vi.advanceTimersByTimeAsync(GACHA_OFFER_POLL_INTERVAL * 3);
        });
        // Every draw has its offer: no more polling.
        expect(mocks.refetch).toHaveBeenCalledTimes(calls);
    });

    test('stops polling after the timeout and leaves only Done', async () => {
        vi.useFakeTimers();
        const POLLS = Math.floor(GACHA_OFFER_POLL_TIMEOUT / GACHA_OFFER_POLL_INTERVAL);
        openModal([draw('1')]);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(GACHA_OFFER_POLL_TIMEOUT);
        });
        expect(mocks.refetch).toHaveBeenCalledTimes(POLLS);
        expect(screen.queryByText('Checking buyback offer…')).toBeNull();
        expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(GACHA_OFFER_POLL_INTERVAL * 5);
        });
        expect(mocks.refetch).toHaveBeenCalledTimes(POLLS);
    });

    test('closing the modal stops the polling', async () => {
        vi.useFakeTimers();
        openModal([draw('1')]);

        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
        await act(async () => {
            await vi.advanceTimersByTimeAsync(GACHA_OFFER_POLL_INTERVAL * 3);
        });
        expect(mocks.refetch).not.toHaveBeenCalled();
    });
});
