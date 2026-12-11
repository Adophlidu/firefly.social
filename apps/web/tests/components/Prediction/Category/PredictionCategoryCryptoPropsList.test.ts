import { Locale } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getGammaEventsWithBookmarkStatus, listInPage, useSuspenseInfiniteQuery } = vi.hoisted(() => ({
    getGammaEventsWithBookmarkStatus: vi.fn(),
    listInPage: vi.fn(() => null),
    useSuspenseInfiniteQuery: vi.fn(() => ({
        data: [],
        hasNextPage: false,
        isFetching: false,
        fetchNextPage: vi.fn(),
    })),
}));

vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useSuspenseInfiniteQuery,
}));
vi.mock('#/components/ListInPage.js', () => ({ ListInPage: listInPage }));
vi.mock('#/components/Prediction/PredictionPolymarketListItem.js', () => ({
    PredictionPolymarketListItem: vi.fn(() => null),
}));
vi.mock('#/hooks/useFireflyAccountId.js', () => ({ useFireflyAccountId: () => 'account-1' }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => Locale.zhHans }));
vi.mock('#/providers/firefly/prediction/getEventList.js', () => ({ getEventList: vi.fn() }));
vi.mock('#/providers/firefly/prediction/getGammaEvents.js', () => ({
    GAMMA_EVENTS_PAGE_SIZE: 20,
    getGammaEventsWithBookmarkStatus,
}));

import { PredictionCategoryCryptoPropsList } from '#/components/Prediction/Category/PredictionCategoryCryptoPropsList.js';
import { enrichSlugListWithCryptoTree } from '#/helpers/prediction/category/enrichSlugListWithCryptoTree.js';
import { resolveCategorySlugContext } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

interface CapturedInfiniteQueryOptions {
    getNextPageParam: (
        lastPage: PolymarketEventListData[],
        allPages: PolymarketEventListData[][],
        lastPageParam: number,
    ) => number | undefined;
    queryFn: (options: { pageParam: number }) => Promise<PolymarketEventListData[]>;
    queryKey: unknown[];
    refetchInterval?: number;
    select: (data: { pages: PolymarketEventListData[][] }) => PolymarketEventListData[];
}

function getCapturedQueryOptions(): CapturedInfiniteQueryOptions {
    return (useSuspenseInfiniteQuery.mock.calls as unknown as Array<[CapturedInfiniteQueryOptions]>)[0]![0];
}

function makeCryptoContext(slugs: string[]) {
    const slugList = enrichSlugListWithCryptoTree([{ slug: 'crypto', label: 'Crypto', sub_slug: [] }]);
    const context = resolveCategorySlugContext(slugList, slugs);
    if (!context) throw new Error(`Failed to resolve crypto context for ${slugs.join('/')}`);
    return context;
}

describe('PredictionCategoryCryptoPropsList', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getGammaEventsWithBookmarkStatus.mockResolvedValue([]);
    });

    it('fetches Quick Buy 5m by earliest endDate ascending with crypto intersection and 60s refresh', async () => {
        renderToStaticMarkup(
            createElement(PredictionCategoryCryptoPropsList, {
                context: makeCryptoContext(['crypto', 'quick-buy', '5m']),
            }),
        );

        const options = getCapturedQueryOptions();
        expect(options.refetchInterval).toBe(60_000);

        await options.queryFn({ pageParam: 0 });
        expect(getGammaEventsWithBookmarkStatus).toHaveBeenCalledWith({
            tag_id: [21, 102892],
            tag_match: 'all',
            offset: 0,
            order: 'endDate',
            ascending: true,
            locale: Locale.zhHans,
            end_date_min: expect.any(String),
            exclude_tag_id: [833],
        });
    });

    it.each([
        ['15m', 102467],
        ['1h', 102175],
        ['4h', 102531],
        ['daily', 102281],
    ] as const)('fetches Quick Buy %s with crypto intersection and ascending endDate order', async (period, tagId) => {
        renderToStaticMarkup(
            createElement(PredictionCategoryCryptoPropsList, {
                context: makeCryptoContext(['crypto', 'quick-buy', period]),
            }),
        );

        const options = getCapturedQueryOptions();
        expect(options.refetchInterval).toBe(60_000);

        await options.queryFn({ pageParam: 20 });
        expect(getGammaEventsWithBookmarkStatus).toHaveBeenCalledWith({
            tag_id: [21, tagId],
            tag_match: 'all',
            offset: 20,
            order: 'endDate',
            ascending: true,
            locale: Locale.zhHans,
            end_date_min: expect.any(String),
            exclude_tag_id: [833],
        });
    });

    it('keeps non-Quick-Buy tabs ordered by volume24hr descending without refetchInterval', async () => {
        renderToStaticMarkup(
            createElement(PredictionCategoryCryptoPropsList, {
                context: makeCryptoContext(['crypto', 'weekly']),
            }),
        );

        const options = getCapturedQueryOptions();
        expect(options.refetchInterval).toBeUndefined();

        await options.queryFn({ pageParam: 0 });
        expect(getGammaEventsWithBookmarkStatus).toHaveBeenCalledWith({
            tag_id: [21, 102264],
            tag_match: 'all',
            offset: 0,
            order: 'volume24hr',
            ascending: false,
            locale: Locale.zhHans,
        });
    });
});
