import { SUPPORTED_ANONYMOUS_POST_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { useContext, useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import {
    type AnonymousPostAvailability,
    AnonymousPostAvailabilityContext,
    DISABLED_ANONYMOUS_POST_AVAILABILITY,
} from '#/contexts/AccountScopedQueriesContext.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getPostByAnonymousRateLimits } from '#/providers/firefly/endpoint/getPostByAnonymousRateLimits.js';

/** Reads the root subscription; see AccountScopedQueriesProvider. */
export function useAnonymousPostAvailability(): AnonymousPostAvailability {
    return useContext(AnonymousPostAvailabilityContext);
}

/** The query itself. Mounted once, by AccountScopedQueriesProvider. */
export function useAnonymousPostAvailabilityQuery(): AnonymousPostAvailability {
    const isLogin = useIsLoginFirefly();
    const enabled =
        isLogin &&
        envs.external.NEXT_PUBLIC_POST_BY_ANONYMOUS === STATUS.Enabled &&
        SUPPORTED_ANONYMOUS_POST_SOURCES.length > 0;

    const { isLoading, isRefetching, data } = useQuery({
        enabled,
        staleTime: STALE_TIMES.MINUTE_1,

        queryKey: ['rate-limits', 'post-by-anonymous'],
        queryFn: () => getPostByAnonymousRateLimits(),
    });

    const loading = isLoading || isRefetching;

    // Stable identity: every consumer of the context re-renders when it changes.
    return useMemo(() => {
        if (!enabled) return DISABLED_ANONYMOUS_POST_AVAILABILITY;

        const sources: SocialSource[] = compact([
            data?.copyToAnoncast ? Source.Farcaster : null,
            data?.copyToTwitter ? Source.Twitter : null,
        ]).filter((x) => SUPPORTED_ANONYMOUS_POST_SOURCES.includes(x));

        return {
            data,
            loading,
            canPost: loading ? false : !!data?.can_post && data.daily_remaining > 0 && sources.length > 0,
            sources,
        };
    }, [enabled, data, loading]);
}
