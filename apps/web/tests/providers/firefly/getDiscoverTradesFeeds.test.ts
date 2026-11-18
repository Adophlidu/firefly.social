import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetch } = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

import { getDiscoverPerpsFeed } from '#/providers/firefly/feed/getDiscoverPerpsFeed.js';
import { getDiscoverSwapsFeed } from '#/providers/firefly/feed/getDiscoverSwapsFeed.js';

describe.each([
    ['getDiscoverSwapsFeed', getDiscoverSwapsFeed, '/v2/feed/discover/swaps'],
    ['getDiscoverPerpsFeed', getDiscoverPerpsFeed, '/v2/feed/discover/perps'],
])('%s', (_name, getFeed, path) => {
    beforeEach(() => {
        fetch.mockReset();
    });

    test('requests the first page with the default size and no cursor', async () => {
        fetch.mockResolvedValue({ code: 200, data: { result: [{ id: 1 }], cursor: 'next' } });
        const signal = new AbortController().signal;

        const page = await getFeed(createIndicator(undefined, ''), undefined, signal);

        expect(fetch).toHaveBeenCalledExactlyOnceWith(`https://example.com${path}?size=20`, { signal });
        expect(page.data).toEqual([{ id: 1 }]);
        expect(page.nextIndicator?.id).toBe('next');
    });

    test('forwards the cursor and ends the feed when none comes back', async () => {
        fetch.mockResolvedValue({ code: 200, data: { result: [], cursor: null } });

        const page = await getFeed(createIndicator(undefined, 'uuid.20'), 20);

        expect(fetch.mock.calls[0]?.[0]).toBe(`https://example.com${path}?size=20&cursor=uuid.20`);
        expect(page.nextIndicator).toBeUndefined();
    });
});
