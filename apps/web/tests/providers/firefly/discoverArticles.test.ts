import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetch, urlcat } = vi.hoisted(() => ({
    fetch: vi.fn(),
    urlcat: vi.fn(() => 'https://example.com/discover/articles'),
}));

vi.mock('urlcat', () => ({ default: urlcat }));
vi.mock('#/helpers/formatArticleFromFirefly.js', () => ({ formatArticleFromFirefly: vi.fn() }));
vi.mock('#/helpers/getCookies.js', () => ({ getLocalFromClientCookies: () => 'en' }));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({
    resolveFireflyResponseData: () => ({ cursor: null, result: [] }),
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

import { discoverArticles } from '#/providers/firefly/article/discoverArticles.js';

describe('discoverArticles', () => {
    beforeEach(() => {
        fetch.mockReset();
        fetch.mockResolvedValue({});
        urlcat.mockClear();
    });

    test('forwards the requested page size and abort signal', async () => {
        const signal = new AbortController().signal;
        const indicator = createIndicator(undefined, 'cursor', 7);

        await discoverArticles(indicator, undefined, signal, { language: 'cn', withSession: false });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/discover/articles/timeline_v2',
            expect.objectContaining({ cursor: 'cursor', language: 'cn', size: 7 }),
        );
        expect(fetch).toHaveBeenCalledWith('https://example.com/discover/articles', { signal }, { withSession: false });
    });
});
