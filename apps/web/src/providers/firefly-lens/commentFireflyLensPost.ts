import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { commentFireflyLensPostDirect } from '#/providers/firefly-lens/fireflyLensPostActionApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** Mirrors `commentLensPost.ts` — publishes via the Firefly Social Account's own session client. */
export async function commentFireflyLensPost(postId: string, draftPost: Post): Promise<{ postId: string }> {
    const comment = draftPost.metadata.content?.content ?? '';
    return commentFireflyLensPostDirect(
        postId,
        comment,
        draftPost.channel?.id ? safeEvmAddress(draftPost.channel.id) : undefined,
    );
}
