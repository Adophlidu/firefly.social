import type { BookmarkType, FireflyPlatform } from '@dimensiondev/enums';
import { skipToken, useQuery } from '@tanstack/react-query';

import { getBookmarkStatus } from '#/batches/getBookmarkStatus.js';
import { FetchError, FireflyUnauthorizedError } from '#/constants/error.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

const MAX_RETRIES = 3;

// A 401 won't heal on retry; retrying only multiplies the request burst.
export function shouldRetryBookmarkQuery(failureCount: number, error: unknown) {
    if (FireflyUnauthorizedError.is(error)) return false;
    if (error instanceof FetchError && error.status === 401) return false;
    return failureCount < MAX_RETRIES;
}

export function useHasBookmarked(platform: FireflyPlatform, id: string, postType?: BookmarkType, disabled?: boolean) {
    // Bookmarks are scoped to the Firefly account, so a social-only login has nothing to query.
    const isLogin = useIsLoginFirefly();

    const result = useQuery({
        queryKey: ['has-bookmarked', platform, id, isLogin],
        staleTime: STALE_TIMES.MINUTE_5,
        enabled: !disabled && isLogin,
        retry: shouldRetryBookmarkQuery,
        queryFn: disabled ? skipToken : () => getBookmarkStatus(platform, id, postType),
    });

    return {
        ...result,
        data: result.data?.status === true,
        bookmarkId: result.data?.id,
    };
}
