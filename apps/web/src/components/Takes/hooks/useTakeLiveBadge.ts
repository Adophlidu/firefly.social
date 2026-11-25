import { Source } from '@dimensiondev/enums';
import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { type TakeBadgeTarget, takeBadgeTargetKey, type TakeLiveBadgeState } from '#/helpers/ltp1TakeBadges.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { getTakeLiveBadge, type TakeLiveBadgeData, type TakeLiveBadgeResult } from '#/services/getTakeLiveBadge.js';

/** The Lens account a Take or reply was written by; only Lens posts get a live badge. */
export function resolveTakeAuthorAccount(post: Pick<Post, 'source' | 'author'>): string | null {
    return post.source === Source.Lens && post.author.profileId ? post.author.profileId.toLowerCase() : null;
}

/** One query per author and target; the Takes filter reads the same cache. */
export function takeLiveBadgeQueryOptions(author: string | null, target: TakeBadgeTarget | null) {
    return queryOptions({
        queryKey: ['take-live-badge', author, target ? takeBadgeTargetKey(target) : null],
        queryFn: () => {
            if (!author || !target) throw new Error('Unreachable: the query is disabled without an author and target');
            return getTakeLiveBadge(author, target);
        },
        enabled: !!author && !!target,
        staleTime: STALE_TIMES.MINUTE_1,
        retry: 1,
    });
}

export function toTakeLiveBadgeState(
    query: Pick<UseQueryResult<TakeLiveBadgeResult>, 'data' | 'isError'>,
): TakeLiveBadgeState<TakeLiveBadgeData> {
    if (query.data) return query.data;
    return query.isError ? { status: 'error' } : { status: 'pending' };
}

/** The author's live position in `target`; pending until it loads, `error` when a lookup failed. */
export function useTakeLiveBadge(post: Pick<Post, 'source' | 'author'>, target: TakeBadgeTarget | null) {
    const query = useQuery(takeLiveBadgeQueryOptions(resolveTakeAuthorAccount(post), target));
    return toTakeLiveBadgeState(query);
}
