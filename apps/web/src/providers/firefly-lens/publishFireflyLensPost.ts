import { post } from '@lens-protocol/client/actions';

import { safeEvmAddress } from '@/helpers/safeEvmAddress.js';
import { fireflyLensSessionClientHolder } from '@/providers/firefly-lens/LensSessionClientHolder.js';
import { ensurePostToLensResult } from '@/providers/lens/ensurePostToLensResult.js';
import { formatLensPostRules } from '@/providers/lens/formatLensPostRules.js';
import type { Post } from '@/providers/types/SocialMedia.js';

/** Mirrors `publishLensPost.ts` — publishes via the Firefly Social Account's own session client. */
export async function publishFireflyLensPost(draftPost: Post): Promise<{ postId: string }> {
    if (!draftPost.metadata.contentURI) throw new Error('No content to publish.');

    return ensurePostToLensResult(
        post(fireflyLensSessionClientHolder.sessionClient, {
            contentUri: draftPost.metadata.contentURI,
            rules: formatLensPostRules(draftPost.restrictions),
            feed: draftPost.channel?.feedId ? safeEvmAddress(draftPost.channel.feedId) : undefined,
        }),
        true,
        fireflyLensSessionClientHolder.sessionClient,
    );
}
