import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { quoteLensPostViaSocialApi } from '#/providers/lens/lensSocialApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function quoteLensPost(postId: string, draftPost: Post): Promise<{ postId: string }> {
    const intro = draftPost.metadata.content?.content ?? '';
    return quoteLensPostViaSocialApi(
        postId,
        intro,
        draftPost.restrictions,
        draftPost.channel?.id ? safeEvmAddress(draftPost.channel.id) : undefined,
    );
}
