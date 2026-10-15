import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { publishFireflyLensPostDirect } from '#/providers/firefly-lens/fireflyLensPostActionApi.js';
import { formatLensPostRules } from '#/providers/lens/formatLensPostRules.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** Mirrors `publishLensPost.ts` — publishes via the Firefly Social Account's own session client. */
export async function publishFireflyLensPost(draftPost: Post): Promise<{ postId: string }> {
    if (!draftPost.metadata.contentURI) throw new Error('No content to publish.');

    return publishFireflyLensPostDirect(
        draftPost.metadata.contentURI,
        formatLensPostRules(draftPost.restrictions),
        draftPost.channel?.feedId ? safeEvmAddress(draftPost.channel.feedId) : undefined,
    );
}
