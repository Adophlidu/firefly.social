import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { getFeed, publicGetFeed } = vi.hoisted(() => ({ getFeed: vi.fn(), publicGetFeed: vi.fn() }));

vi.mock('#/providers/bsky/SessionHolder.js', () => ({
    bskySessionHolder: {
        agent: { app: { bsky: { feed: { getFeed } } } },
        publicAgent: { app: { bsky: { feed: { getFeed: publicGetFeed } } } },
    },
}));
vi.mock('#/providers/bsky/resolveBskyResponseData.js', () => ({
    resolveBskyResponseData: () => ({ feed: [], cursor: undefined }),
}));

import { discoverBskyPosts } from '#/providers/bsky/discoverBskyPosts.js';

describe('discoverBskyPosts', () => {
    beforeEach(() => {
        getFeed.mockReset();
        getFeed.mockResolvedValue({});
        publicGetFeed.mockReset();
        publicGetFeed.mockResolvedValue({});
    });

    test('forwards the requested limit and abort signal', async () => {
        const signal = new AbortController().signal;

        await discoverBskyPosts(createIndicator(undefined, '', 10), signal);

        expect(getFeed).toHaveBeenCalledWith(expect.objectContaining({ cursor: undefined, limit: 10 }), { signal });
    });

    test('uses the public agent for an anonymous request', async () => {
        await discoverBskyPosts(createIndicator(undefined, '', 10), undefined, { withSession: false });

        expect(publicGetFeed).toHaveBeenCalledOnce();
        expect(getFeed).not.toHaveBeenCalled();
    });
});
