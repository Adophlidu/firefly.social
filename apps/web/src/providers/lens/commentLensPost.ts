import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { commentLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function commentLensPost(
    postId: string,
    draftPost: Post,
    _signless?: boolean,
): Promise<{ postId: string }> {
    const comment = draftPost.metadata.content?.content ?? '';
    return commentLensPostViaSocialApi(
        postId,
        comment,
        draftPost.channel?.id ? safeEvmAddress(draftPost.channel.id) : undefined,
    );
}
