import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensPostRules } from '#/providers/lens/formatLensPostRules.js';
import { quoteLensPostDirect } from '#/providers/lens/lensPostActionApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function quoteLensPost(postId: string, draftPost: Post): Promise<{ postId: string }> {
    const contentUri = draftPost.metadata.contentURI ?? draftPost.metadata.content?.content;
    if (!contentUri) throw new Error('No content to publish.');
    return quoteLensPostDirect(
        postId,
        contentUri,
        formatLensPostRules(draftPost.restrictions),
        draftPost.channel?.id ? safeEvmAddress(draftPost.channel.id) : undefined,
    );
}
