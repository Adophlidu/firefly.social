import { NotFoundError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { formatFarcasterPostFromFirefly } from '#/providers/farcaster/formatFarcasterPostFromFirefly.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { normalizeCast } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CastResponse } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function getPostById(postId: string): Promise<Post> {
    return farcasterSessionHolder.withSession(async (session) => {
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/cast', {
            hash: postId,
            fid: session?.profileId,
            needRootParentHash: true,
        });
        const { data: cast } = await fireflySessionHolder.fetch<CastResponse>(url, {
            next: {
                revalidate: 300,
            },
        });

        if (!cast) throw new NotFoundError(`Farcaster post not found with postId=${postId}.`);
        const post = formatFarcasterPostFromFirefly(normalizeCast(cast));
        // This endpoint always hydrates the parent and only returns null when it is gone.
        if (cast.parent_hash && !cast.parentCast) return { ...post, isParentDeleted: true };
        return post;
    });
}
