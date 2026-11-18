import { Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { getDiscoverPerpsFeed, getDiscoverSwapsFeed } = vi.hoisted(() => ({
    getDiscoverPerpsFeed: vi.fn(),
    getDiscoverSwapsFeed: vi.fn(),
}));

vi.mock('#/providers/firefly/feed/getDiscoverSwapsFeed.js', () => ({ getDiscoverSwapsFeed }));
vi.mock('#/providers/firefly/feed/getDiscoverPerpsFeed.js', () => ({ getDiscoverPerpsFeed }));
vi.mock('#/providers/firefly/feed/getFollowingSwapsFeed.js', () => ({ getFollowingSwapsFeed: vi.fn() }));
vi.mock('#/providers/firefly/feed/getFollowingPerpsFeed.js', () => ({ getFollowingPerpsFeed: vi.fn() }));
vi.mock('#/providers/firefly/endpoint/getSwapTimelineByAddress.js', () => ({ getSwapTimelineByAddress: vi.fn() }));
vi.mock('#/providers/firefly/perps/getPerpsTimelineByAddress.js', () => ({ getPerpsTimelineByAddress: vi.fn() }));
vi.mock('#/helpers/isRenderableTransactionsItem.js', () => ({
    isRenderableTransactionsItem: (item: { id: string }) => !item.id.startsWith('hidden'),
}));

import { getDiscoverTransactions } from '#/components/Transactions/getTransactions.js';

function swapsPage(timestamps: Array<[hash: string, seconds: number]>, next?: string) {
    return (indicator: PageIndicator) =>
        Promise.resolve(
            createPageable(
                timestamps.map(([hash, timestamp]) => ({ hash, timestamp })),
                indicator,
                next ? createNextIndicator(indicator, next) : undefined,
            ),
        );
}

function perpsPage(events: Array<[txKey: string, seconds: number]>, next?: string) {
    return (indicator: PageIndicator) =>
        Promise.resolve(
            createPageable(
                events.map(([tx_key, event_at]) => ({ tx_key, event_at })),
                indicator,
                next ? createNextIndicator(indicator, next) : undefined,
            ),
        );
}

const BOTH = [Source.Swap, Source.Perps] as const;

describe('getDiscoverTransactions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('loads 20 of each source without a cursor and sorts the batch newest first', async () => {
        getDiscoverSwapsFeed.mockImplementation(
            swapsPage(
                [
                    ['s1', 300],
                    ['s2', 100],
                ],
                'swaps-2',
            ),
        );
        getDiscoverPerpsFeed.mockImplementation(perpsPage([['p1', 200]], 'perps-2'));
        const signal = new AbortController().signal;

        const page = await getDiscoverTransactions([...BOTH], '', signal);

        expect(getDiscoverSwapsFeed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: '' }), 20, signal);
        expect(getDiscoverPerpsFeed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: '' }), 20, signal);
        expect(page.data.map((item) => [item.id, item.source, item.timestamp])).toEqual([
            ['s1', Source.Swap, 300_000],
            ['p1', Source.Perps, 200_000],
            ['s2', Source.Swap, 100_000],
        ]);
        expect(JSON.parse(page.nextIndicator!.id)).toEqual({ [Source.Swap]: 'swaps-2', [Source.Perps]: 'perps-2' });
    });

    test('pages each source with its own cursor and sorts only the new batch', async () => {
        getDiscoverSwapsFeed.mockImplementation(swapsPage([['s3', 900]], 'swaps-3'));
        getDiscoverPerpsFeed.mockImplementation(perpsPage([['p2', 950]], 'perps-3'));

        const page = await getDiscoverTransactions(
            [...BOTH],
            JSON.stringify({ [Source.Swap]: 'swaps-2', [Source.Perps]: 'perps-2' }),
        );

        expect(getDiscoverSwapsFeed.mock.calls[0]?.[0]).toMatchObject({ id: 'swaps-2' });
        expect(getDiscoverPerpsFeed.mock.calls[0]?.[0]).toMatchObject({ id: 'perps-2' });
        // Newer than anything in an earlier batch, yet still returned as its own batch to append.
        expect(page.data.map((item) => item.id)).toEqual(['p2', 's3']);
    });

    test('keeps paging the remaining source after the other one runs out', async () => {
        getDiscoverSwapsFeed.mockImplementation(swapsPage([['s1', 300]], 'swaps-2'));
        getDiscoverPerpsFeed.mockImplementation(perpsPage([['p1', 200]]));

        const first = await getDiscoverTransactions([...BOTH], '');
        expect(JSON.parse(first.nextIndicator!.id)).toEqual({ [Source.Swap]: 'swaps-2' });

        vi.clearAllMocks();
        getDiscoverSwapsFeed.mockImplementation(swapsPage([['s2', 100]]));
        const second = await getDiscoverTransactions([...BOTH], first.nextIndicator!.id);

        expect(getDiscoverPerpsFeed).not.toHaveBeenCalled();
        expect(second.data.map((item) => item.id)).toEqual(['s2']);
        expect(second.nextIndicator).toBeUndefined();
    });

    test('requests only the selected source', async () => {
        getDiscoverPerpsFeed.mockImplementation(perpsPage([['p1', 200]], 'perps-2'));

        const page = await getDiscoverTransactions([Source.Perps], '');

        expect(getDiscoverSwapsFeed).not.toHaveBeenCalled();
        expect(JSON.parse(page.nextIndicator!.id)).toEqual({ [Source.Perps]: 'perps-2' });
    });

    test('drops items that cannot be rendered', async () => {
        getDiscoverSwapsFeed.mockImplementation(
            swapsPage([
                ['hidden-1', 300],
                ['s1', 100],
            ]),
        );

        const page = await getDiscoverTransactions([Source.Swap], '');

        expect(page.data.map((item) => item.id)).toEqual(['s1']);
    });

    test('fails the whole batch when one source fails, so an expired cursor reaches the caller', async () => {
        const expired = new Error('cursor expired');
        getDiscoverSwapsFeed.mockImplementation(swapsPage([['s1', 300]], 'swaps-2'));
        getDiscoverPerpsFeed.mockRejectedValue(expired);

        await expect(
            getDiscoverTransactions([...BOTH], JSON.stringify({ [Source.Swap]: 'a', [Source.Perps]: 'b' })),
        ).rejects.toBe(expired);
    });
});
