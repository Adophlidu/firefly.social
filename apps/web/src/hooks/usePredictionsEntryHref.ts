import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { getEventSlugList } from '#/providers/firefly/prediction/getEventSlugList.js';
import { POLYMARKET_FIREFLY_SLUG } from '#/providers/prediction/polymarket/constants.js';

/** The predictions landing page: the first real category, or `trending` until the list loads. */
export function usePredictionsEntryHref() {
    const { data } = useQuery({
        queryKey: ['bets', 'slugs-list'],
        queryFn: () => getEventSlugList(),
        staleTime: STALE_TIMES.INFINITY,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
    });

    return useMemo(() => {
        const firstNormalSlug = data?.find((x) => x.slug !== POLYMARKET_FIREFLY_SLUG)?.slug;
        return RouteResolver.predictionCategory({ slugs: firstNormalSlug || 'trending', appendRoot: false });
    }, [data]);
}
