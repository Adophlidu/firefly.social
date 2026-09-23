import { Locale, PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetch, urlcat } = vi.hoisted(() => ({
    fetch: vi.fn(),
    urlcat: vi.fn(() => 'https://example.com/feed/discover/bets'),
}));

vi.mock('urlcat', () => ({ default: urlcat }));
vi.mock('#/helpers/formatPolymarketFromFirefly.js', () => ({
    formatPolymarketFromFirefly: (activity: unknown) => activity,
}));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({
    resolveFireflyResponseData: () => ({ cursor: 'next', result: [{ slug: 'prediction' }] }),
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

import { getDiscoverBetsFeed } from '#/providers/firefly/feed/getDiscoverBetsFeed.js';

describe('getDiscoverBetsFeed', () => {
    beforeEach(() => {
        fetch.mockReset();
        fetch.mockResolvedValue({});
        urlcat.mockClear();
    });

    test('forwards size, cursor, cancellation, and anonymous session policy', async () => {
        const signal = new AbortController().signal;
        const indicator = createIndicator(undefined, 'cursor', 7);

        const page = await getDiscoverBetsFeed({
            indicator,
            locale: Locale.zhHant,
            platforms: [PredictionPlatform.Polymarket],
            signal,
            withSession: false,
        });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/feed/discover/bets',
            expect.objectContaining({
                cursor: 'cursor',
                platform: PredictionPlatform.Polymarket,
                size: 7,
            }),
        );
        expect(urlcat).not.toHaveBeenCalledWith(
            'https://example.com',
            '/v2/feed/discover/bets',
            expect.objectContaining({ locale: expect.anything() }),
        );
        expect(fetch).toHaveBeenCalledWith(
            'https://example.com/feed/discover/bets',
            { signal },
            { withSession: false },
        );
        expect(page.data).toEqual([{ slug: 'prediction' }]);
        expect(page.nextIndicator?.id).toBe('next');
    });

    test('omits a blank first-page cursor so the strict feed validator does not 400', async () => {
        await getDiscoverBetsFeed({ indicator: createIndicator(undefined, '', 10) });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/feed/discover/bets',
            expect.objectContaining({ cursor: undefined }),
        );
    });
});
