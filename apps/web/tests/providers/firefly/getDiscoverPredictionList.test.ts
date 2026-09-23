import { Locale, PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetch, urlcat } = vi.hoisted(() => ({
    fetch: vi.fn(),
    urlcat: vi.fn(() => 'https://example.com/discover/bets'),
}));

vi.mock('urlcat', () => ({ default: urlcat }));
vi.mock('#/helpers/formatPolymarketFromFirefly.js', () => ({
    formatPolymarketFromFirefly: (activity: unknown) => activity,
}));
vi.mock('#/helpers/prediction/resolvePolymarketLocale.js', () => ({
    resolvePolymarketLocale: (locale: Locale) => `resolved-${locale}`,
}));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({
    resolveFireflyResponseData: () => ({ cursor: 'next', result: [{ slug: 'prediction' }] }),
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

import { getDiscoverPredictionList } from '#/providers/firefly/prediction/getDiscoverPredictionList.js';

describe('getDiscoverPredictionList', () => {
    beforeEach(() => {
        fetch.mockReset();
        fetch.mockResolvedValue({});
        urlcat.mockClear();
    });

    test('forwards size, locale, cancellation, and anonymous session policy', async () => {
        const signal = new AbortController().signal;
        const indicator = createIndicator(undefined, 'cursor', 7);

        const page = await getDiscoverPredictionList({
            indicator,
            locale: Locale.zhHant,
            platforms: [PredictionPlatform.Polymarket],
            signal,
            withSession: false,
        });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/discover/bets',
            expect.objectContaining({
                cursor: 'cursor',
                locale: `resolved-${Locale.zhHant}`,
                platform: PredictionPlatform.Polymarket,
                size: 7,
            }),
        );
        expect(fetch).toHaveBeenCalledWith('https://example.com/discover/bets', { signal }, { withSession: false });
        expect(page.data).toEqual([{ slug: 'prediction' }]);
        expect(page.nextIndicator?.id).toBe('next');
    });
});
