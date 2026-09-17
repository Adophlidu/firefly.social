import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensPostRules } from '#/providers/lens/formatLensPostRules.js';
import { publishLensPostDirect } from '#/providers/lens/lensPostActionApi.js';
import type { Notification, Post } from '#/providers/types/SocialMedia.js';

export async function publishLensPost(draftPost: Post): Promise<{ postId: string }> {
    if (!draftPost.metadata.contentURI) throw new Error('No content to publish.');

    return publishLensPostDirect(
        draftPost.metadata.contentURI,
        formatLensPostRules(draftPost.restrictions),
        draftPost.channel?.feedId ? safeEvmAddress(draftPost.channel.feedId) : undefined,
    );
}
