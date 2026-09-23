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

import { discoverPosts } from '#/providers/firefly/endpoint/discoverPosts.js';

describe('discoverPosts', () => {
    beforeEach(() => {
        fetch.mockReset();
        fetch.mockResolvedValue({});
        urlcat.mockClear();
    });

    test('forwards the requested page size and abort signal', async () => {
        const signal = new AbortController().signal;
        const indicator = createIndicator(undefined, 'cursor', 10);

        await discoverPosts(indicator, signal);

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/discover/farcaster/timeline',
            expect.objectContaining({ cursor: 'cursor', size: 10 }),
        );
        expect(fetch).toHaveBeenCalledWith('https://example.com/discover', { signal }, undefined);
    });

    test('does not include viewer identity or authorization in an anonymous request', async () => {
        await discoverPosts(createIndicator(undefined, '', 10), undefined, { withSession: false });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/discover/farcaster/timeline',
            expect.objectContaining({ size: 10, sourceFid: undefined }),
        );
        expect(fetch).toHaveBeenCalledWith(
            'https://example.com/discover',
            { signal: undefined },
            { withSession: false },
        );
    });
});
