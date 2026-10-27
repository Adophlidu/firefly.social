import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getClosedPositions } from '#/providers/firefly/prediction/getClosedPositions.js';
import { getCurrentPositions } from '#/providers/firefly/prediction/getCurrentPositions.js';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch: fetchMock },
}));
vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.example' },
}));

function page(rows: Array<Record<string, unknown>>, nextCursor: string | null = null) {
    return { code: 0, data: { result: rows, next_cursor: nextCursor } };
}

function requestedUrl(call = 0) {
    return new URL(String(fetchMock.mock.calls[call]?.[0]));
}

beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(page([]));
});

describe('getClosedPositions', () => {
    test('queries v3 with status=CLOSED and the v3 sort name', async () => {
        await getClosedPositions({ address: '0xabc', sortBy: 'REALIZEDPNL', sortDirection: 'DESC' });

        const url = requestedUrl();
        expect(url.pathname).toBe('/v3/polymarket/current/positions');
        expect(url.searchParams.get('status')).toBe('CLOSED');
        expect(url.searchParams.get('sort_by')).toBe('REALIZED_PNL');
        expect(url.searchParams.get('sort_direction')).toBe('DESC');
        expect(url.searchParams.has('filter_type')).toBe(false);
    });

    test('drops sort values v3 does not support', async () => {
        await getClosedPositions({ address: '0xabc', sortBy: 'TITLE' });

        expect(requestedUrl().searchParams.has('sort_by')).toBe(false);
    });

    test('pages by next_cursor and keeps a pending settlement as null', async () => {
        fetchMock.mockResolvedValue(
            page([{ condition_id: '0x1', realized_pnl: null, last_event_at: 1_780_000_000 }], 'cursor-2'),
        );

        const first = await getClosedPositions({ address: '0xabc' });
        expect(first.data[0]).toMatchObject({ conditionId: '0x1', realizedPnl: null, timestamp: 1_780_000_000 });
        expect(first.nextIndicator?.id).toBe('cursor-2');

        // Infinite queries rebuild the indicator from `getNextPageParam`'s id alone (index 0).
        await getClosedPositions({ address: '0xabc', indicator: createIndicator(undefined, first.nextIndicator?.id) });
        expect(requestedUrl(1).searchParams.get('cursor')).toBe('cursor-2');
    });

    test('stops paging when next_cursor is null', async () => {
        const result = await getClosedPositions({ address: '0xabc' });
        expect(result.nextIndicator).toBeUndefined();
    });
});

describe('getCurrentPositions', () => {
    test('follows the cursor from an indicator rebuilt by an infinite query', async () => {
        await getCurrentPositions({ address: '0xabc', indicator: createIndicator(undefined, 'cursor-2') });

        expect(requestedUrl().searchParams.get('cursor')).toBe('cursor-2');
    });

    test.each(['', '0'])('starts from the first page for indicator id %j', async (id) => {
        await getCurrentPositions({ address: '0xabc', indicator: createIndicator(undefined, id) });

        expect(requestedUrl().searchParams.has('cursor')).toBe(false);
    });

    test('asks for OPEN rows above the dust threshold', async () => {
        await getCurrentPositions({ address: '0xabc' });

        const url = requestedUrl();
        expect(url.searchParams.get('status')).toBe('OPEN');
        expect(url.searchParams.get('sort_by')).toBe('CURRENT_VALUE');
        expect(url.searchParams.get('filter_type')).toBe('TOKENS');
        expect(url.searchParams.get('filter_amount')).toBe('0.1');
    });

    test('drops redeemable OPEN rows and refills the page from the next cursor', async () => {
        fetchMock
            .mockResolvedValueOnce(
                page(
                    [
                        { condition_id: '0x1', redeemable: false },
                        { condition_id: '0x2', redeemable: true },
                    ],
                    'cursor-2',
                ),
            )
            .mockResolvedValueOnce(page([{ condition_id: '0x3', redeemable: false }], 'cursor-3'));

        const result = await getCurrentPositions({ address: '0xabc', limit: 2 });

        expect(result.data.map((row) => row.conditionId)).toEqual(['0x1', '0x3']);
        expect(requestedUrl(1).searchParams.get('cursor')).toBe('cursor-2');
        expect(requestedUrl(1).searchParams.get('limit')).toBe('1');
        expect(result.nextIndicator?.id).toBe('cursor-3');
    });
});
