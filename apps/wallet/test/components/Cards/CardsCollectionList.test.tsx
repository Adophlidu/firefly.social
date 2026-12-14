// @vitest-environment jsdom

import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import type { CollectionItem } from '@dimensiondev/renaiss/types';
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CardsCollectionList } from '#/components/Cards/CardsCollectionList.js';

import { itemFixture } from './fixtures.js';
import { mount } from './render.js';

const mocks = vi.hoisted(() => ({
    account: { isReady: true, isLoading: false, isError: false },
    collection: {
        items: [] as CollectionItem[],
        pendingTokenIds: new Set<string>() as ReadonlySet<string>,
        isLoading: false,
        isError: false,
        hasNextPage: false,
        isFetchingNextPage: false,
        refetch: vi.fn(),
        fetchNextPage: vi.fn(),
    },
    request: vi.fn(),
}));

vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => mocks.account }));
vi.mock('#/hooks/cards/useCardsCollection.js', () => ({ useCardsCollection: () => mocks.collection }));
vi.mock('#/hooks/cards/useAcceptCardsBuyback.js', () => ({
    useAcceptCardsBuyback: () => ({ accept: vi.fn(), acceptingKey: null }),
}));
vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request: mocks.request },
}));
vi.mock('#/components/Cards/icons/info.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/wallet-empty.svg', () => ({ default: () => null }));

let view: ReturnType<typeof mount> | undefined;

function items(count: number) {
    return Array.from({ length: count }, (_, index) => itemFixture(String(index + 1)));
}

function cells() {
    return view?.container.querySelectorAll('li') ?? [];
}

function showMoreButton() {
    return [...(view?.container.querySelectorAll('button') ?? [])].find((button) =>
        button.textContent?.includes('Show more'),
    );
}

beforeEach(() => {
    mocks.account = { isReady: true, isLoading: false, isError: false };
    mocks.collection = {
        ...mocks.collection,
        items: [],
        isLoading: false,
        isError: false,
        hasNextPage: false,
        isFetchingNextPage: false,
    };
    vi.clearAllMocks();
});

afterEach(() => {
    view?.unmount();
    view = undefined;
});

describe('CardsCollectionList with a limit (wallets home)', () => {
    it('shows 5 cells, then 5 more per Show more, until everything is shown', () => {
        mocks.collection.items = items(8);
        view = mount(createElement(CardsCollectionList, { limit: 5, pageStep: 5 }));
        expect(cells()).toHaveLength(5);

        act(() => showMoreButton()?.click());
        expect(cells()).toHaveLength(8);
        expect(showMoreButton()).toBeUndefined();
        expect(mocks.collection.fetchNextPage).not.toHaveBeenCalled();
    });

    it('fetches the next pages when the loaded cells run out', () => {
        mocks.collection.items = items(5);
        mocks.collection.hasNextPage = true;
        view = mount(createElement(CardsCollectionList, { limit: 5, pageStep: 5 }));
        expect(cells()).toHaveLength(5);

        act(() => showMoreButton()?.click());
        expect(mocks.collection.fetchNextPage).toHaveBeenCalledTimes(1);
    });

    it('opens Card Detail in the main window when a cell is tapped', () => {
        mocks.collection.items = items(1);
        view = mount(createElement(CardsCollectionList, { limit: 5 }));

        act(() => view?.container.querySelector<HTMLButtonElement>('button[aria-label="Card 1"]')?.click());
        expect(mocks.request).toHaveBeenCalledWith(IframeBridgeMethod.NAVIGATE, { path: '/cards/card/1' });
    });
});

describe('CardsCollectionList states', () => {
    it('shows skeletons while loading', () => {
        mocks.collection.isLoading = true;
        view = mount(createElement(CardsCollectionList, { limit: 5 }));
        expect(view.container.querySelectorAll('.animate-pulse')).toHaveLength(2);
    });

    it('shows the empty state without an action when the account holds no cards', () => {
        view = mount(createElement(CardsCollectionList, { limit: 5 }));
        expect(view.container.textContent).toContain('You have no cards yet');
        expect(view.container.querySelectorAll('button')).toHaveLength(0);
    });

    it('offers Retry on an error', () => {
        mocks.collection.isError = true;
        view = mount(createElement(CardsCollectionList, { limit: 5 }));
        const retry = [...view.container.querySelectorAll('button')].find((button) =>
            button.textContent?.includes('Retry'),
        );
        act(() => retry?.click());
        expect(mocks.collection.refetch).toHaveBeenCalledTimes(1);
    });
});
