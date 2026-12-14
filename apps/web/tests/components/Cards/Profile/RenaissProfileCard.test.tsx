/// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { RenaissProfileCard } from '#/components/Cards/Profile/RenaissProfileCard.js';

const mocks = vi.hoisted(() => ({
    getRenaissUser: vi.fn(),
    getRenaissWalletFunding: vi.fn(),
    getRenaissUserCards: vi.fn(),
    getBuybackOffers: vi.fn(),
    cardsFlag: { current: true },
}));

vi.mock('#/providers/firefly/cards/getRenaissUser.js', () => ({ getRenaissUser: mocks.getRenaissUser }));
vi.mock('#/providers/firefly/cards/getRenaissWalletFunding.js', () => ({
    getRenaissWalletFunding: mocks.getRenaissWalletFunding,
}));
vi.mock('#/providers/firefly/cards/getRenaissUserCards.js', () => ({ getRenaissUserCards: mocks.getRenaissUserCards }));
vi.mock('#/providers/firefly/cards/getBuybackOffers.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/cards/getBuybackOffers.js')>()),
    getBuybackOffers: mocks.getBuybackOffers,
}));
vi.mock('#/constants/featureFlags.js', () => ({
    FEATURE_FLAGS: {
        get cards() {
            return mocks.cardsFlag.current;
        },
    },
}));
vi.mock('#/esm/Image.js', () => ({ Image: ({ alt }: { alt: string }) => <img alt={alt} /> }));
vi.mock('@dimensiondev/ui/CopyTextButton', () => ({
    CopyTextButton: ({ text }: { text: string }) => <button aria-label={`copy ${text}`} />,
}));

const WALLET = '0x1111111111111111111111111111111111111111';
const SAFE = '0xa1b20000000000000000000000000000000000d4';

function renderCard(address = WALLET) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={queryClient}>
            <RenaissProfileCard address={address} />
        </QueryClientProvider>,
    );
}

beforeEach(() => {
    mocks.getRenaissUser.mockReset();
    mocks.getRenaissWalletFunding.mockReset();
    mocks.getRenaissUserCards.mockReset();
    mocks.getBuybackOffers.mockReset();
    mocks.getBuybackOffers.mockResolvedValue({ offers: [], pagination: { hasMore: false } });
    mocks.cardsFlag.current = true;
});

afterEach(cleanup);

describe('RenaissProfileCard', () => {
    test('renders nothing when the wallet has no Renaiss account', async () => {
        mocks.getRenaissUser.mockResolvedValue(null);
        const { container } = renderCard();

        await waitFor(() => expect(mocks.getRenaissUser).toHaveBeenCalledWith(WALLET));
        expect(container.innerHTML).toBe('');
        expect(mocks.getRenaissUserCards).not.toHaveBeenCalled();
    });

    test('renders nothing when the account has no Safe yet', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: null });
        const { container } = renderCard();

        await waitFor(() => expect(mocks.getRenaissUser).toHaveBeenCalled());
        expect(container.innerHTML).toBe('');
    });

    test('skips the lookup for non-EVM addresses', () => {
        const { container } = renderCard('7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU');

        expect(mocks.getRenaissUser).not.toHaveBeenCalled();
        expect(container.innerHTML).toBe('');
    });

    test('shows the Safe, Portfolio (cash + BBBV) and the card total', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        // $10.5 cash
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '10500000000000000000' } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [
                { tokenId: '1', buybackBaseValueInUsd: '32500' },
                { tokenId: '2', buybackBaseValueInUsd: '1000' },
                { tokenId: '3', buybackBaseValueInUsd: null },
            ],
            pagination: { total: 18, hasMore: true },
        });
        renderCard();

        expect(await screen.findByText('Renaiss')).toBeTruthy();
        expect(screen.getByText(/^0xa1b2\.\.\.00d4$/i)).toBeTruthy();
        expect(await screen.findByText('$345.5')).toBeTruthy();
        expect(screen.getByText('18')).toBeTruthy();
        expect(mocks.getRenaissWalletFunding).toHaveBeenCalledWith(SAFE);
        expect(mocks.getRenaissUserCards).toHaveBeenCalledWith(SAFE, expect.objectContaining({ offset: 0 }));
    });

    test('falls back to the loaded count with a + when the total is missing', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '0' } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [{ tokenId: '1' }, { tokenId: '2' }],
            pagination: { hasMore: true },
        });
        renderCard();

        expect(await screen.findByText('2+')).toBeTruthy();
    });

    test('adds buyback-window cards (offers) to Portfolio and the count', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '1000000000000000000' } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [{ tokenId: '1', buybackBaseValueInUsd: '1000' }],
            pagination: { total: 1, hasMore: false },
        });
        mocks.getBuybackOffers.mockResolvedValue({
            offers: [
                // Already owned: not counted twice.
                { tokenId: '1', checkoutId: 'a', buybackBaseValueInUsd: '1000' },
                { tokenId: '2', checkoutId: 'b', buybackBaseValueInUsd: '2550' },
            ],
            pagination: { hasMore: false },
        });
        renderCard();

        // $1 cash + $10 owned + $25.5 in the buyback window
        expect(await screen.findByText('$36.5')).toBeTruthy();
        expect(screen.getByText('2')).toBeTruthy();
    });

    test('renders nothing and makes no request while the Cards flag is off', async () => {
        mocks.cardsFlag.current = false;
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: SAFE });
        const { container } = renderCard();

        await Promise.resolve();
        expect(container.innerHTML).toBe('');
        expect(mocks.getRenaissUser).not.toHaveBeenCalled();
    });
});
