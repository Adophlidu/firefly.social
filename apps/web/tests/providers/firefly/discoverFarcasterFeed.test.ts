import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetch, holder, urlcat } = vi.hoisted(() => ({
    fetch: vi.fn(),
    holder: { session: { profileId: 'viewer-fid' } as { profileId: string } | null },
    urlcat: vi.fn(() => 'https://example.com/discover'),
}));

vi.mock('urlcat', () => ({ default: urlcat }));
vi.mock('#/providers/farcaster/SessionHolder.js', () => ({ farcasterSessionHolder: holder }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({
    resolveFireflyResponseData: () => ({ casts: [], cursor: null }),
}));
vi.mock('#/providers/farcaster/formatFarcasterPostFromFirefly.js', () => ({
    formatFarcasterPostFromFirefly: vi.fn(),
}));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

import { discoverFarcasterFeed } from '#/providers/firefly/feed/discoverFarcasterFeed.js';

describe('discoverFarcasterFeed', () => {
    beforeEach(() => {
        fetch.mockReset();
        fetch.mockResolvedValue({});
        urlcat.mockClear();
    });

    test('forwards the requested page size and abort signal', async () => {
        const signal = new AbortController().signal;
        const indicator = createIndicator(undefined, 'cursor', 10);

        await discoverFarcasterFeed(indicator, signal);

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/feed/discover/farcaster',
            expect.objectContaining({ cursor: 'cursor', size: 10 }),
        );
        expect(fetch).toHaveBeenCalledWith('https://example.com/discover', { signal }, undefined);
    });

    test('does not include viewer identity or authorization in an anonymous request', async () => {
        await discoverFarcasterFeed(createIndicator(undefined, '', 10), undefined, { withSession: false });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/feed/discover/farcaster',
            expect.objectContaining({ size: 10, sourceFid: undefined }),
        );
        expect(fetch).toHaveBeenCalledWith(
            'https://example.com/discover',
            { signal: undefined },
            { withSession: false },
        );
    });
});
