import { EMPTY_LIST } from '@dimensiondev/constants';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { compact } from 'lodash-es';

import { PostAtUri } from '#/providers/bsky/AtUri.js';
import { hasBskyModerationCause } from '#/providers/bsky/bskyModeration.js';
import { AppBskyFeed } from '#/providers/bsky/contentChecker.js';
import { formatBskyFeedPost } from '#/providers/bsky/formatBskyFeedPost.js';
import { resolveBskyResponseData } from '#/providers/bsky/resolveBskyResponseData.js';
import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function getBskyCommentsById(
    postId: string,
    indicator?: PageIndicator,
    signal?: AbortSignal,
): Promise<Pageable<Post, PageIndicator>> {
    const atUri = PostAtUri.fromId(postId).toUri();
    const response = await bskySessionHolder.agent.getPostThread(
        {
            uri: atUri,
            depth: 10,
        },
        { signal },
    );
    const data = resolveBskyResponseData(response, `Failed to getCommentsById atUri = ${atUri}.`);
    const did = bskySessionHolder.session?.did;
    if (!AppBskyFeed.isThreadViewPost(data.thread)) {
        return createPageable(EMPTY_LIST, createIndicator(indicator));
    }
    // Preferences belong to a signed-in account; the public AppView answers 501 without one.
    const preferences = did
        ? await runInSafeAsync(() => bskySessionHolder.agent.getPreferences({ signal }), { signal })
        : null;
    const replies = compact(
        data.thread.replies?.map((x) => {
            if (!AppBskyFeed.isThreadViewPost(x)) return null;
            if (preferences) {
                const moderated = hasBskyModerationCause(x.post, preferences.moderationPrefs, did);
                if (moderated) return null;
            }
            return formatBskyFeedPost(x);
        }),
    );
    return createPageable(replies, createIndicator(indicator));
}
