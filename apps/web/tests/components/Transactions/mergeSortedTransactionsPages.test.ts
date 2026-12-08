import { Source } from '@dimensiondev/enums';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { describe, expect, test } from 'vitest';

import { mergeSortedTransactionsPages } from '#/components/Transactions/mergeSortedTransactionsPages.js';
import type { TransactionsItem } from '#/providers/types/Firefly.js';

function fakeItem(source: Source.Perps | Source.Prediction, timestamp: number): TransactionsItem {
    return { source, data: {}, timestamp, id: `${source}-${timestamp}` } as TransactionsItem;
}

function page(data: TransactionsItem[], activeSourceKeys: string[] | null): Pageable<TransactionsItem, PageIndicator> {
    const indicator = createIndicator();
    if (!activeSourceKeys) return createPageable(data, indicator);

    const nextParams = Object.fromEntries(activeSourceKeys.map((key) => [key, createIndicator()]));
    return createPageable(data, indicator, createNextIndicator(indicator, JSON.stringify(nextParams)));
}

describe('mergeSortedTransactionsPages', () => {
    test('holds back a caught-up source items older than an active source has yet to reach', () => {
        // Perps only fetched down to t=100 so far and may still fetch older items;
        // Prediction already reached t=50, but Perps could still return something
        // between 50 and 100 that would need to land above it.
        const result = mergeSortedTransactionsPages([
            page(
                [fakeItem(Source.Perps, 100), fakeItem(Source.Prediction, 90), fakeItem(Source.Prediction, 50)],
                [Source.Perps, Source.Prediction],
            ),
        ]);

        expect(result.map((item) => item.timestamp)).toEqual([100]);
    });

    test('reveals held-back items once the lagging source catches up', () => {
        const firstPage = page(
            [fakeItem(Source.Perps, 100), fakeItem(Source.Prediction, 90), fakeItem(Source.Prediction, 50)],
            [Source.Perps, Source.Prediction],
        );
        const secondPage = page([fakeItem(Source.Perps, 80)], [Source.Perps, Source.Prediction]);

        const result = mergeSortedTransactionsPages([firstPage, secondPage]);

        // Perps has now fetched down to t=80, so the t=90 Prediction item can no
        // longer be displaced by a future Perps page and becomes safe to show.
        expect(result.map((item) => item.timestamp)).toEqual([100, 90, 80]);
    });

    test('shows everything once every source has exhausted its pages', () => {
        const result = mergeSortedTransactionsPages([
            page([fakeItem(Source.Perps, 100), fakeItem(Source.Prediction, 90), fakeItem(Source.Prediction, 50)], null),
        ]);

        expect(result.map((item) => item.timestamp)).toEqual([100, 90, 50]);
    });

    test('does not block on an active source that has not returned anything yet', () => {
        const result = mergeSortedTransactionsPages([
            page([fakeItem(Source.Prediction, 90), fakeItem(Source.Prediction, 50)], [Source.Perps, Source.Prediction]),
        ]);

        expect(result.map((item) => item.timestamp)).toEqual([90, 50]);
    });

    test('a custom renderable check replaces the feed-surface one', () => {
        const result = mergeSortedTransactionsPages(
            [page([fakeItem(Source.Perps, 100), fakeItem(Source.Prediction, 90)], null)],
            (item) => item.source === Source.Perps,
        );

        expect(result.map((item) => item.source)).toEqual([Source.Perps]);
    });
});
