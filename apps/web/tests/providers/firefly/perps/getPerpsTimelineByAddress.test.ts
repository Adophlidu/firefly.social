import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, afterEach, describe, expect, test, vi } from 'vitest';

import type { HyperliquidUserFill } from '#/providers/firefly/perps/adaptUserFillsToPerpsActivities.js';

const { fetch, resolveData, userFillsByTime } = vi.hoisted(() => ({
    fetch: vi.fn(),
    resolveData: vi.fn(),
    userFillsByTime: vi.fn(),
}));

vi.mock('@dimensiondev/perps-core', () => ({
    createPerpsClient: () => ({ info: { userFillsByTime }, close: () => Promise.resolve() }),
}));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({ resolveFireflyResponseData: resolveData }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

const { getPerpsTimelineByAddress } = await import('#/providers/firefly/perps/getPerpsTimelineByAddress.js');

const NOW = 1_700_000_000_000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_LOOKBACK_MS = 3 * 365 * 24 * 60 * 60 * 1000;
const ADDRESS = '0x0b8aa35c28b7c6ab18f11dc168f437a8a69fd4f8';

function fill(overrides: Partial<HyperliquidUserFill> = {}): HyperliquidUserFill {
    return {
        coin: 'BTC',
        px: '100',
        sz: '1',
        side: 'B',
        time: NOW - 1_000,
        startPosition: '0',
        dir: 'Open Long',
        closedPnl: '0',
        hash: '0x' + 'a'.repeat(64),
        oid: 1,
        crossed: true,
        fee: '0',
        ...overrides,
    };
}

describe('getPerpsTimelineByAddress', () => {
    beforeEach(() => {
        vi.spyOn(Date, 'now').mockReturnValue(NOW);
        fetch.mockReset();
        resolveData.mockReset();
        resolveData.mockReturnValue({ result: [], cursor: null });
        userFillsByTime.mockReset();
        userFillsByTime.mockResolvedValue([]);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('an empty backend first page falls back to one small Hyperliquid window', async () => {
        userFillsByTime.mockResolvedValue([fill()]);

        const page = await getPerpsTimelineByAddress(ADDRESS, undefined);

        expect(userFillsByTime).toHaveBeenCalledTimes(1);
        expect(userFillsByTime).toHaveBeenCalledWith({
            user: ADDRESS,
            startTime: NOW - WEEK_MS,
            endTime: NOW,
            aggregateByTime: true,
        });
        expect(page.data).toHaveLength(1);
        expect(page.data[0].coin).toBe('BTC');
        expect(page.nextIndicator?.id).toBe(`hyperliquid:${NOW - WEEK_MS}:${WEEK_MS}`);
    });

    test('a backend page with rows never reaches Hyperliquid', async () => {
        resolveData.mockReturnValue({ result: [{ coin: 'BTC' }], cursor: '1795510201518:0xhash' });

        const page = await getPerpsTimelineByAddress(ADDRESS, undefined);

        expect(userFillsByTime).not.toHaveBeenCalled();
        expect(page.data).toHaveLength(1);
        expect(page.nextIndicator?.id).toBe('1795510201518:0xhash');
    });

    test('a fallback continuation page skips the backend entirely', async () => {
        userFillsByTime.mockResolvedValue([fill({ time: NOW - WEEK_MS - 5_000 })]);

        const endMs = NOW - WEEK_MS;
        const page = await getPerpsTimelineByAddress(
            ADDRESS,
            undefined,
            createIndicator(undefined, `hyperliquid:${endMs}:${WEEK_MS}`),
        );

        expect(fetch).not.toHaveBeenCalled();
        expect(userFillsByTime).toHaveBeenCalledWith({
            user: ADDRESS,
            startTime: endMs - WEEK_MS,
            endTime: endMs,
            aggregateByTime: true,
        });
        expect(page.data).toHaveLength(1);
    });

    test('the inclusive endTime boundary is not returned twice', async () => {
        userFillsByTime.mockResolvedValue([fill({ time: NOW - WEEK_MS }), fill({ time: NOW - WEEK_MS - 1 })]);

        const endMs = NOW - WEEK_MS;
        const page = await getPerpsTimelineByAddress(
            ADDRESS,
            undefined,
            createIndicator(undefined, `hyperliquid:${endMs}:${WEEK_MS}`),
        );

        // The fill at exactly endTime already came back with the previous page.
        expect(page.data).toHaveLength(1);
        expect(page.data[0].event_at).toBe(Math.floor((NOW - WEEK_MS - 1) / 1000));
    });

    test('an empty window doubles the next one to keep digging for old trades', async () => {
        const endMs = NOW - WEEK_MS;
        const page = await getPerpsTimelineByAddress(
            ADDRESS,
            undefined,
            createIndicator(undefined, `hyperliquid:${endMs}:${WEEK_MS}`),
        );

        expect(page.data).toHaveLength(0);
        expect(page.nextIndicator?.id).toBe(`hyperliquid:${endMs - WEEK_MS}:${WEEK_MS * 2}`);
    });

    test('pagination stops at the lookback floor', async () => {
        const windowMs = MAX_LOOKBACK_MS / 4;
        const endMs = NOW - MAX_LOOKBACK_MS + windowMs;

        const page = await getPerpsTimelineByAddress(
            ADDRESS,
            undefined,
            createIndicator(undefined, `hyperliquid:${endMs}:${windowMs}`),
        );

        expect(userFillsByTime).toHaveBeenCalled();
        expect(page.nextIndicator).toBeUndefined();
    });

    test('a corrupt fallback cursor ends the list instead of throwing', async () => {
        const page = await getPerpsTimelineByAddress(
            ADDRESS,
            undefined,
            createIndicator(undefined, 'hyperliquid:oops'),
        );

        expect(fetch).not.toHaveBeenCalled();
        expect(userFillsByTime).not.toHaveBeenCalled();
        expect(page.data).toHaveLength(0);
        expect(page.nextIndicator).toBeUndefined();
    });

    test('a failing address is skipped while the others still fill the page', async () => {
        const other = '0xc3ec9f6ad2bae9e2a320cdcd2355ce3acd576e1c';
        userFillsByTime.mockRejectedValueOnce(new Error('rate limited')).mockResolvedValueOnce([fill()]);

        const page = await getPerpsTimelineByAddress([ADDRESS, other], undefined);

        expect(userFillsByTime).toHaveBeenCalledTimes(2);
        expect(page.data).toHaveLength(1);
        expect(page.data[0].owner).toBe(other);
    });
});
