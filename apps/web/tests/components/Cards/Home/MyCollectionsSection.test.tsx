/// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ACCEPT_COOLDOWN_MS, MyCollectionsSection } from '#/components/Cards/Home/MyCollectionsSection.js';
import type { BuybackOffer, GachaBuybackResponse } from '@dimensiondev/renaiss/types';

const mocks = vi.hoisted(() => ({
    accept: vi.fn(),
    acceptingKey: null as string | null,
    enqueueSuccess: vi.fn(),
    offers: [] as BuybackOffer[],
    offersState: { isPending: false, isLoading: false, isError: false },
    refetchOffers: vi.fn(),
}));

vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({
    useRenaissAccount: () => ({
        isLoggedIn: true,
        isPending: false,
        isLoading: false,
        isError: false,
        accountAddress: '0xsafe',
    }),
}));
vi.mock('#/hooks/cards/useBuybackOffers.js', () => ({
    useBuybackOffers: () => ({
        offers: mocks.offers,
        ...mocks.offersState,
        hasNextPage: false,
        refetch: mocks.refetchOffers,
    }),
}));
// The card-detail merge is covered by its own test; here the offers pass through as they are.
vi.mock('#/hooks/cards/useOfferCardDetails.js', () => ({
    useOfferCardDetails: (offers: BuybackOffer[]) => ({ offers, pendingTokenIds: new Set<string>() }),
}));
vi.mock('#/hooks/cards/useMyCards.js', () => ({
    useMyCards: () => ({ cards: [], isPending: false, isLoading: false, isError: false, hasNextPage: false }),
}));
vi.mock('#/hooks/cards/useAcceptBuyback.js', () => ({
    useAcceptBuyback: () => ({ accept: mocks.accept, acceptingKey: mocks.acceptingKey, error: null }),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueSuccessMessage: mocks.enqueueSuccess }));
vi.mock('#/components/Cards/shared/CollectionCardCell.js', () => ({
    CollectionCardCell: ({
        card,
        offer,
        onAccept,
        accepting,
        acceptDisabled,
    }: {
        card: { name: string };
        offer: BuybackOffer | null;
        onAccept: (offer: BuybackOffer) => void;
        accepting: boolean;
        acceptDisabled: boolean;
    }) => (
        <button
            type="button"
            aria-busy={accepting}
            data-accept-disabled={acceptDisabled}
            onClick={() => offer && onAccept(offer)}
        >
            {card.name}
        </button>
    ),
}));

const OFFER: BuybackOffer = {
    packId: 'pack-uuid',
    vendingMachineAddress: '0x2',
    buybackAuthorization: { buybackIds: ['b1'], token: '0xusdt', amount: '1' },
    buybackAmountInUsdt: '17000000000000000000',
    buybackBaseValueInUsd: '2000',
    expiresAt: null,
    tokenId: '1',
    checkoutId: 'c-1',
    settlementId: null,
    cardName: 'Feraligatr',
    setName: null,
    cardNumber: null,
    tier: 'B',
    frontImageUrl: null,
};

beforeEach(() => {
    vi.clearAllMocks();
    mocks.offers = [OFFER];
    mocks.offersState = { isPending: false, isLoading: false, isError: false };
    mocks.acceptingKey = null;
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('MyCollectionsSection', () => {
    test('accepts an offer through useAcceptBuyback and confirms the sale', async () => {
        mocks.accept.mockImplementation(
            async (_offer: BuybackOffer, options?: { onSuccess?: (result: GachaBuybackResponse) => void }) => {
                options?.onSuccess?.({ totalAmountInUsdt: '17850000000000000000', txHash: '0xtx' });
            },
        );
        render(<MyCollectionsSection />);

        fireEvent.click(screen.getByRole('button', { name: 'Feraligatr' }));

        expect(mocks.accept).toHaveBeenCalledWith(OFFER, expect.objectContaining({ onSuccess: expect.any(Function) }));
        expect(mocks.enqueueSuccess).toHaveBeenCalledWith('Sold for $17.85');
    });

    test('marks the offer being accepted', () => {
        mocks.acceptingKey = 'c-1';
        render(<MyCollectionsSection />);
        expect(screen.getByRole('button', { name: 'Feraligatr' }).getAttribute('aria-busy')).toBe('true');
    });

    test('disables every Accept for a cooldown after a sale and ignores clicks meanwhile', async () => {
        vi.useFakeTimers();
        const second: BuybackOffer = { ...OFFER, tokenId: '2', checkoutId: 'c-2', cardName: 'Rotom V' };
        mocks.offers = [OFFER, second];
        mocks.accept.mockImplementation(
            async (_offer: BuybackOffer, options?: { onSuccess?: (result: GachaBuybackResponse) => void }) => {
                options?.onSuccess?.({ totalAmountInUsdt: '17850000000000000000', txHash: '0xtx' });
            },
        );
        render(<MyCollectionsSection />);

        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Feraligatr' })));
        const rotom = screen.getByRole('button', { name: 'Rotom V' });
        expect(rotom.getAttribute('data-accept-disabled')).toBe('true');

        fireEvent.click(rotom);
        expect(mocks.accept).toHaveBeenCalledTimes(1);

        act(() => vi.advanceTimersByTime(ACCEPT_COOLDOWN_MS));
        expect(rotom.getAttribute('data-accept-disabled')).toBe('false');
        fireEvent.click(rotom);
        expect(mocks.accept).toHaveBeenCalledTimes(2);
        expect(mocks.accept).toHaveBeenLastCalledWith(second, expect.anything());
    });

    test('does not start a cooldown when the sale fails', () => {
        mocks.accept.mockResolvedValue(null);
        render(<MyCollectionsSection />);

        fireEvent.click(screen.getByRole('button', { name: 'Feraligatr' }));
        fireEvent.click(screen.getByRole('button', { name: 'Feraligatr' }));
        expect(mocks.accept).toHaveBeenCalledTimes(2);
    });

    test('shows the skeleton while a failed fetch waits for its retry (pending but not fetching)', () => {
        mocks.offers = [];
        mocks.offersState = { isPending: true, isLoading: false, isError: false };
        render(<MyCollectionsSection />);

        expect(screen.getByTestId('my-collections-loading')).toBeTruthy();
        expect(screen.queryByText('You have no cards yet')).toBeNull();
    });

    test('shows the error state with Retry when the offers fail', () => {
        mocks.offers = [];
        mocks.offersState = { isPending: false, isLoading: false, isError: true };
        render(<MyCollectionsSection />);

        expect(screen.queryByText('You have no cards yet')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(mocks.refetchOffers).toHaveBeenCalledTimes(1);
    });

    test('shows the empty state once the queries settled with no cards', () => {
        mocks.offers = [];
        render(<MyCollectionsSection />);

        expect(screen.getByText('You have no cards yet')).toBeTruthy();
    });
});
