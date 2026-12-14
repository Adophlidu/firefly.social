/// @vitest-environment jsdom
import { FireflyApiError } from '@dimensiondev/utils/error';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useBuybackOffers } from '#/hooks/cards/useBuybackOffers.js';
import { useCardsPortfolio } from '#/hooks/cards/useCardsPortfolio.js';
import { useMyCards } from '#/hooks/cards/useMyCards.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useRenaissFunding } from '#/hooks/cards/useRenaissFunding.js';
import { useRenaissPortfolioValue } from '#/hooks/cards/useRenaissPortfolioValue.js';

const mocks = vi.hoisted(() => ({
    session: { current: null as { profileId: string } | null },
    getRenaissAccount: vi.fn(),
    getRenaissWalletFunding: vi.fn(),
    getRenaissUserCards: vi.fn(),
    getBuybackOffers: vi.fn(),
}));

vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { use: { currentProfileSession: () => mocks.session.current } },
}));
vi.mock('#/providers/firefly/cards/getRenaissAccount.js', () => ({ getRenaissAccount: mocks.getRenaissAccount }));
vi.mock('#/providers/firefly/cards/getRenaissWalletFunding.js', () => ({
    getRenaissWalletFunding: mocks.getRenaissWalletFunding,
}));
vi.mock('#/providers/firefly/cards/getRenaissUserCards.js', () => ({ getRenaissUserCards: mocks.getRenaissUserCards }));
vi.mock('#/providers/firefly/cards/getBuybackOffers.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/cards/getBuybackOffers.js')>()),
    getBuybackOffers: mocks.getBuybackOffers,
}));

function render<T>(hook: () => T) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(hook, { wrapper });
}

const readyAccount = {
    network: 'mainnet',
    chainId: 56,
    ready: true,
    onboarded: true,
    ownerWalletAddress: '0xSafe',
    depositAddress: '0xSafe',
    fireflyWalletAddress: null,
    permit2Approved: true,
};

beforeEach(() => {
    mocks.session.current = null;
    for (const mock of [
        mocks.getRenaissAccount,
        mocks.getRenaissWalletFunding,
        mocks.getRenaissUserCards,
        mocks.getBuybackOffers,
    ]) {
        mock.mockReset();
    }
    mocks.getBuybackOffers.mockResolvedValue({ offers: [], pagination: { hasMore: false } });
});

describe('useRenaissAccount', () => {
    test('stays idle while signed out', () => {
        const { result } = render(() => useRenaissAccount());

        expect(mocks.getRenaissAccount).not.toHaveBeenCalled();
        expect(result.current).toMatchObject({
            isLoggedIn: false,
            account: null,
            isReady: false,
            accountAddress: null,
        });
    });

    test('exposes readiness and the Safe address', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockResolvedValue(readyAccount);
        const { result } = render(() => useRenaissAccount());

        await waitFor(() => expect(result.current.isReady).toBe(true));
        expect(result.current.accountAddress).toBe('0xSafe');
    });

    test('maps the empty code-0 account (never created) to no account', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockResolvedValue({
            ...readyAccount,
            ready: false,
            onboarded: false,
            ownerWalletAddress: null,
            depositAddress: null,
            permit2Approved: false,
        });
        const { result } = render(() => useRenaissAccount());

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(result.current).toMatchObject({ account: null, isReady: false, accountAddress: null });
    });

    test('maps "account not created" (2704) to no account', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockRejectedValue(new FireflyApiError('not created', 2704));
        const { result } = render(() => useRenaissAccount());

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(result.current.account).toBeNull();
    });
});

describe('useRenaissFunding', () => {
    test('is disabled without a Safe', () => {
        render(() => useRenaissFunding(null));
        expect(mocks.getRenaissWalletFunding).not.toHaveBeenCalled();
    });
});

describe('useBuybackOffers', () => {
    test('pages by offset and dedupes offers', async () => {
        mocks.getBuybackOffers
            .mockResolvedValueOnce({
                offers: [
                    { tokenId: '1', checkoutId: 'a' },
                    { tokenId: '2', checkoutId: 'b' },
                ],
                pagination: { hasMore: true },
            })
            .mockResolvedValueOnce({
                offers: [
                    { tokenId: '2', checkoutId: 'b' },
                    { tokenId: '3', checkoutId: 'c' },
                ],
                pagination: { hasMore: false },
            });
        const { result } = render(() => useBuybackOffers('0xSafe'));

        await waitFor(() => expect(result.current.offers).toHaveLength(2));
        expect(result.current.hasNextPage).toBe(true);

        await act(async () => {
            await result.current.fetchNextPage();
        });

        await waitFor(() => expect(result.current.offers.map((offer) => offer.checkoutId)).toEqual(['a', 'b', 'c']));
        expect(mocks.getBuybackOffers).toHaveBeenLastCalledWith('0xSafe', { limit: 20, offset: 2 });
        expect(result.current.hasNextPage).toBe(false);
    });
});

describe('useMyCards', () => {
    test('stops paging on an empty page even when hasMore is set', async () => {
        mocks.getRenaissUserCards.mockResolvedValue({ cards: [], pagination: { hasMore: true } });
        const { result } = render(() => useMyCards('0xSafe'));

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(result.current.hasNextPage).toBe(false);
        expect(result.current.cards).toEqual([]);
    });
});

describe('useCardsPortfolio', () => {
    test('shows $-- while signed out', () => {
        const { result } = render(() => useCardsPortfolio());
        expect(result.current).toMatchObject({ cashText: '$--', portfolioText: '$--' });
    });

    test('shows $0 once the account query says there is no Renaiss account', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockResolvedValue(null);
        const { result } = render(() => useCardsPortfolio());

        await waitFor(() => expect(result.current.portfolioText).toBe('$0'));
        expect(result.current.cashText).toBe('$0');
        expect(mocks.getRenaissWalletFunding).not.toHaveBeenCalled();
    });

    test('keeps $-- when the account query fails', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockRejectedValue(new Error('boom'));
        const { result } = render(() => useCardsPortfolio());

        await waitFor(() => expect(mocks.getRenaissAccount).toHaveBeenCalled());
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current).toMatchObject({ cashText: '$--', portfolioText: '$--' });
    });

    test('portfolio = cash + BBBV of the owned cards', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockResolvedValue(readyAccount);
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '510000000000000000' } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [
                { tokenId: '1', buybackBaseValueInUsd: '2000' },
                { tokenId: '2', buybackBaseValueInUsd: '8000' },
                { tokenId: '3', buybackBaseValueInUsd: null },
            ],
            pagination: { hasMore: false },
        });
        const { result } = render(() => useCardsPortfolio());

        await waitFor(() => expect(result.current.portfolioText).toBe('$100.51'));
        expect(result.current.cashText).toBe('$0.51');
        expect(mocks.getRenaissWalletFunding).toHaveBeenCalledWith('0xSafe');
    });

    test('portfolio includes the cards still in their buyback window', async () => {
        mocks.session.current = { profileId: 'p1' };
        mocks.getRenaissAccount.mockResolvedValue(readyAccount);
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '0' } });
        mocks.getRenaissUserCards.mockResolvedValue({ cards: [], pagination: { hasMore: false } });
        mocks.getBuybackOffers.mockResolvedValue({
            offers: [{ tokenId: '9', checkoutId: 'z', buybackBaseValueInUsd: '4200' }],
            pagination: { hasMore: false },
        });
        const { result } = render(() => useCardsPortfolio());

        await waitFor(() => expect(result.current.portfolioText).toBe('$42'));
        expect(result.current.cashText).toBe('$0');
    });
});

describe('useRenaissPortfolioValue', () => {
    test('is empty and idle without a Safe', () => {
        const { result } = render(() => useRenaissPortfolioValue(null));

        expect(result.current).toMatchObject({ cash: null, portfolio: null, cardsCount: 0, hasMore: false });
        expect(mocks.getRenaissWalletFunding).not.toHaveBeenCalled();
        expect(mocks.getBuybackOffers).not.toHaveBeenCalled();
    });

    test('counts the backend total plus offers not already owned', async () => {
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '2000000000000000000' } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [{ tokenId: '1', buybackBaseValueInUsd: '500' }],
            pagination: { total: 30, hasMore: true },
        });
        mocks.getBuybackOffers.mockResolvedValue({
            offers: [
                { tokenId: '1', checkoutId: 'a', buybackBaseValueInUsd: '500' },
                { tokenId: '2', checkoutId: 'b', buybackBaseValueInUsd: '150' },
            ],
            pagination: { hasMore: false },
        });
        const { result } = render(() => useRenaissPortfolioValue('0xSafe'));

        await waitFor(() => expect(result.current.portfolio?.toFixed()).toBe('8.5'));
        expect(result.current.cash?.toFixed()).toBe('2');
        expect(result.current.cardsValue.toFixed()).toBe('6.5');
        expect(result.current).toMatchObject({ cardsCount: 31, hasMore: false, isValuePartial: true });
    });

    test('values a failed offers list as 0 and keeps cash plus owned cards', async () => {
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: '2000000000000000000' } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [{ tokenId: '1', buybackBaseValueInUsd: '500' }],
            pagination: { hasMore: false },
        });
        mocks.getBuybackOffers.mockRejectedValue(new Error('OFFER_QUERY_FAILED'));
        const { result } = render(() => useRenaissPortfolioValue('0xSafe'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.portfolio?.toFixed()).toBe('7');
    });

    test('falls back to the loaded count and flags more pages without a total', async () => {
        mocks.getRenaissWalletFunding.mockResolvedValue({ balances: { safeUsdt: null } });
        mocks.getRenaissUserCards.mockResolvedValue({
            cards: [{ tokenId: '1' }, { tokenId: '2' }],
            pagination: { hasMore: true },
        });
        const { result } = render(() => useRenaissPortfolioValue('0xSafe'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current).toMatchObject({ cardsCount: 2, hasMore: true, portfolio: null });
    });
});
