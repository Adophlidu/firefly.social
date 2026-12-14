/// @vitest-environment jsdom
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';

import { ProfileCardsCollection } from '#/components/Cards/Profile/ProfileCardsCollection.js';

const mocks = vi.hoisted(() => ({
    getRenaissUser: vi.fn(),
    getRenaissUserCards: vi.fn(),
    getBuybackOffers: vi.fn(),
    getCard: vi.fn(),
}));

vi.mock('#/providers/firefly/cards/getRenaissUser.js', () => ({ getRenaissUser: mocks.getRenaissUser }));
vi.mock('#/providers/firefly/cards/getRenaissUserCards.js', () => ({ getRenaissUserCards: mocks.getRenaissUserCards }));
vi.mock('#/providers/firefly/cards/getBuybackOffers.js', () => ({ getBuybackOffers: mocks.getBuybackOffers }));
vi.mock('#/providers/firefly/cards/getCard.js', () => ({ getCard: mocks.getCard }));
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: { cards: true } }));
vi.mock('#/esm/Image.js', () => ({ Image: ({ alt }: { alt: string }) => <img alt={alt} /> }));
vi.mock('#/components/Link.js', () => ({
    Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));
vi.mock('#/components/Cards/shared/CardHoverTooltip.js', () => ({
    CardHoverTooltip: ({ children }: { children: ReactNode }) => children,
}));

const WALLET = '0x1111111111111111111111111111111111111111';
const SAFE = '0x2222222222222222222222222222222222222222';

function renderCollection() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={queryClient}>
            <ProfileCardsCollection address={WALLET} />
        </QueryClientProvider>,
    );
}

function card(tokenId: string, buybackBaseValueInUsd = '32500') {
    return { tokenId, name: `Card ${tokenId}`, frontImageUrl: null, buybackBaseValueInUsd };
}

function offer(tokenId: string, buybackBaseValueInUsd: string) {
    return {
        packId: 'pack-uuid',
        vendingMachineAddress: '0x2',
        buybackAuthorization: { buybackIds: [`b-${tokenId}`], token: '0xusdt', amount: '1' },
        buybackAmountInUsdt: '1000000000000000000',
        buybackBaseValueInUsd,
        expiresAt: null,
        tokenId,
        checkoutId: `c-${tokenId}`,
        settlementId: null,
        cardName: `Card ${tokenId}`,
        setName: null,
        cardNumber: null,
        tier: 'B',
        frontImageUrl: null,
    };
}

beforeEach(() => {
    mocks.getRenaissUser.mockReset();
    mocks.getRenaissUserCards.mockReset();
    mocks.getBuybackOffers.mockReset();
    // The fixture offers have no image, so the collection asks for their card detail.
    mocks.getCard.mockReset();
    mocks.getCard.mockRejectedValue(new Error('no detail'));
    mocks.getBuybackOffers.mockResolvedValue({ offers: [], pagination: { hasMore: false } });
});

afterEach(cleanup);

describe('ProfileCardsCollection', () => {
    test('shows the skeleton while loading', () => {
        mocks.getRenaissUser.mockReturnValue(new Promise(() => {}));
        renderCollection();

        expect(screen.getByTestId('profile-cards-skeleton')).toBeTruthy();
    });

    test('shows the error state, not the empty state, while a failed fetch waits for its retry', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissUserCards.mockResolvedValue({ cards: [], pagination: { hasMore: false } });
        mocks.getBuybackOffers.mockRejectedValue(new Error('OFFER_QUERY_FAILED'));
        // The retry of a failed fetch waits while the tab is in the background: pending + paused.
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 0 } } });
        focusManager.setFocused(false);
        onTestFinished(() => focusManager.setFocused(undefined));
        render(
            <QueryClientProvider client={queryClient}>
                <ProfileCardsCollection address={WALLET} />
            </QueryClientProvider>,
        );

        await waitFor(() => expect(mocks.getBuybackOffers).toHaveBeenCalledTimes(1));
        await waitFor(() =>
            expect(
                queryClient.getQueryCache().findAll({ predicate: (query) => query.state.fetchStatus === 'paused' }),
            ).toHaveLength(1),
        );
        // The first fetch already failed: report it now instead of a skeleton for every retry.
        expect(screen.getByText('Failed to load. Please try again.')).toBeTruthy();
        expect(screen.queryByTestId('profile-cards-skeleton')).toBeNull();
        expect(screen.queryByText('No cards yet')).toBeNull();
    });

    test('shows the empty state without a Renaiss account', async () => {
        mocks.getRenaissUser.mockResolvedValue(null);
        renderCollection();

        expect(await screen.findByText('No cards yet')).toBeTruthy();
        expect(mocks.getRenaissUserCards).not.toHaveBeenCalled();
    });

    test('shows the empty state when the Safe holds no cards', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissUserCards.mockResolvedValue({ cards: [], pagination: { hasMore: false } });
        renderCollection();

        expect(await screen.findByText('No cards yet')).toBeTruthy();
    });

    test('shows an error with a working retry', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissUserCards.mockRejectedValueOnce(new Error('boom'));
        mocks.getRenaissUserCards.mockResolvedValue({ cards: [card('1')], pagination: { hasMore: false } });
        renderCollection();

        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
        expect(await screen.findByRole('link', { name: 'Card 1' })).toBeTruthy();
    });

    test('renders the grid linked to card details and loads more pages', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissUserCards
            .mockResolvedValueOnce({ cards: [card('1'), card('2')], pagination: { hasMore: true } })
            .mockResolvedValueOnce({ cards: [card('3')], pagination: { hasMore: false } });
        renderCollection();

        const link = await screen.findByRole('link', { name: 'Card 1' });
        expect(link.getAttribute('href')).toContain('/cards/card/1');
        expect(screen.getAllByText('$325')).toHaveLength(2);

        fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
        expect(await screen.findByRole('link', { name: 'Card 3' })).toBeTruthy();
        expect(mocks.getRenaissUserCards).toHaveBeenLastCalledWith(SAFE, expect.objectContaining({ offset: 2 }));
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull());
    });

    test('lists the cards inside their buyback window first, then the others by BBBV', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [card('1', '1000'), card('2', '90000')],
            pagination: { hasMore: false },
        });
        mocks.getBuybackOffers.mockResolvedValue({ offers: [offer('9', '500')], pagination: { hasMore: false } });
        renderCollection();

        await screen.findByRole('link', { name: 'Card 9' });
        expect(screen.getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual([
            'Card 9',
            'Card 2',
            'Card 1',
        ]);
        expect(mocks.getBuybackOffers).toHaveBeenCalledWith(SAFE, expect.objectContaining({ offset: 0 }));
    });

    test('loads the next page of the offers too', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissUserCards.mockResolvedValue({ cards: [card('1')], pagination: { hasMore: false } });
        mocks.getBuybackOffers
            .mockResolvedValueOnce({ offers: [offer('8', '500')], pagination: { hasMore: true } })
            .mockResolvedValueOnce({ offers: [offer('9', '400')], pagination: { hasMore: false } });
        renderCollection();

        fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));
        expect(await screen.findByRole('link', { name: 'Card 9' })).toBeTruthy();
        expect(mocks.getBuybackOffers).toHaveBeenLastCalledWith(SAFE, expect.objectContaining({ offset: 1 }));
        expect(mocks.getRenaissUserCards).toHaveBeenCalledTimes(1);
    });
});
