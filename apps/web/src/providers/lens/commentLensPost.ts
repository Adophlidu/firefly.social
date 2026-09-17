import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { commentLensPostDirect } from '#/providers/lens/lensPostActionApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function commentLensPost(
    postId: string,
    draftPost: Post,
    _signless?: boolean,
): Promise<{ postId: string }> {
    const contentUri = draftPost.metadata.contentURI ?? draftPost.metadata.content?.content;
    if (!contentUri) throw new Error('No content to publish.');
    return commentLensPostDirect(
        postId,
        contentUri,
        draftPost.channel?.id ? safeEvmAddress(draftPost.channel.id) : undefined,
    );
}
