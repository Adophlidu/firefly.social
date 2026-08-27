import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { DISCOVER_AT_URI } from '#/constants/bsky.js';
import { formatBskyFeedPost } from '#/providers/bsky/formatBskyFeedPost.js';
import { resolveBskyResponseData } from '#/providers/bsky/resolveBskyResponseData.js';
import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import type { DiscoverPostsOptions, Post } from '#/providers/types/SocialMedia.js';

export async function discoverBskyPosts(
    indicator?: PageIndicator,
    signal?: AbortSignal,
    options?: DiscoverPostsOptions,
): Promise<Pageable<Post, PageIndicator>> {
    const agent = options?.withSession === false ? bskySessionHolder.publicAgent : bskySessionHolder.agent;
    const response = await agent.app.bsky.feed.getFeed(
        {
            feed: DISCOVER_AT_URI,
            cursor: indicator?.id || undefined,
            limit: indicator?.size,
        },
        {
            signal,
        },
    );
    const data = resolveBskyResponseData(response, 'Failed to discoverPosts');

    return createPageable(
        data.feed.map(formatBskyFeedPost),
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
