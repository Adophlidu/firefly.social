import { post } from '@lens-protocol/client/actions';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { fireflyLensSessionClientHolder } from '#/providers/firefly-lens/LensSessionClientHolder.js';
import { ensurePostToLensResult } from '#/providers/lens/ensurePostToLensResult.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** Mirrors `commentLensPost.ts` — publishes via the Firefly Social Account's own session client. */
export async function commentFireflyLensPost(postId: string, draftPost: Post): Promise<{ postId: string }> {
    const comment = draftPost.metadata.content?.content ?? '';
    return ensurePostToLensResult(
        post(fireflyLensSessionClientHolder.sessionClient, {
            contentUri: comment,
            commentOn: { post: postId },
            feed: draftPost.channel?.id ? safeEvmAddress(draftPost.channel.id) : undefined,
        }),
        true,
        fireflyLensSessionClientHolder.sessionClient,
    );
}
