import { NotFoundError } from '@dimensiondev/utils/error';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensPostRules } from '#/providers/lens/formatLensPostRules.js';
import { fetchLensGroupWithStats } from '#/providers/lens/lensGroupApi.js';
import { quoteLensPostDirect } from '#/providers/lens/lensPostActionApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function quoteLensPost(postId: string, draftPost: Post): Promise<{ postId: string }> {
    const contentUri = draftPost.metadata.contentURI ?? draftPost.metadata.content?.content;
    if (!contentUri) throw new Error('No content to publish.');

    const { channel } = draftPost;
    let feedId = channel?.feedId;
    if (channel && !feedId) {
        // Cloud drafts only store the group address. Omitting the feed would publish outside the club.
        const { group } = await fetchLensGroupWithStats(safeEvmAddress(channel.id));
        feedId = group?.feed?.address;
        if (!feedId) throw new NotFoundError('Lens club feed not found');
    }

    return quoteLensPostDirect(
        postId,
        contentUri,
        formatLensPostRules(draftPost.restrictions),
        feedId ? safeEvmAddress(feedId) : undefined,
    );
}
