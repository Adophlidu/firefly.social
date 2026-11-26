'use client';

import { type Locale, PredictionPlatform, Source } from '@dimensiondev/enums';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getEventDetail } from '#/providers/firefly/prediction/getEventDetail.js';

/**
 * The Polymarket event-by-slug query. Uses the same query key as
 * `PredictionContext` (`[Source.Prediction, 'event', platform, slug]`) so the
 * cache is shared with the event-detail page — opening a card then the detail
 * page does not refetch.
 */
const PolymarketCanonical = `${PredictionPlatform.Polymarket}:canonical`;

export function betsEventBySlugQueryOptions(slug: string | undefined, locale: Locale) {
    return queryOptions({
        queryKey: [Source.Prediction, 'event', PredictionPlatform.Polymarket, slug],
        staleTime: STALE_TIMES.MINUTE_30,
        enabled: !!slug,
        queryFn: !slug
            ? skipToken
            : () =>
                  getEventDetail(PredictionPlatform.Polymarket, {
                      id: slug,
                      isMutil: false,
                      locale,
                  }),
    });
}

/**
 * The event in Polymarket's source language (no locale), for what a Take writes
 * on-chain: every reader shows the published title, whatever the publisher's UI
 * language. Keyed apart from `betsEventBySlugQueryOptions`, whose cache holds the
 * viewer's localised copy.
 */
export function canonicalBetsEventBySlugQueryOptions(slug: string | undefined) {
    return queryOptions({
        queryKey: [Source.Prediction, 'event', PolymarketCanonical, slug],
        staleTime: STALE_TIMES.MINUTE_30,
        enabled: !!slug,
        queryFn: !slug ? skipToken : () => getEventDetail(PredictionPlatform.Polymarket, { id: slug, isMutil: false }),
    });
}

/** Fetch a Polymarket prediction event by its slug. */
export function useBetsEventBySlug(slug: string | undefined) {
    const locale = useLocale();
    const { data } = useQuery(betsEventBySlugQueryOptions(slug, locale));
    return data ?? undefined;
}
