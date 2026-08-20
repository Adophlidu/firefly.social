import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { publishLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';
import type { Notification, Post } from '#/providers/types/SocialMedia.js';

export async function publishLensPost(draftPost: Post): Promise<{ postId: string }> {
    if (!draftPost.metadata.contentURI) throw new Error('No content to publish.');

    return publishLensPostViaSocialApi(
        draftPost.metadata.contentURI,
        draftPost.restrictions,
        draftPost.channel?.feedId ? safeEvmAddress(draftPost.channel.feedId) : undefined,
    );
}
