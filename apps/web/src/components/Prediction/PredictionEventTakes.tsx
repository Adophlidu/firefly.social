'use client';

import { Locale, PredictionPlatform } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { t } from '@lingui/core/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { memo, useContext, useMemo } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { TakesSurface } from '#/components/Takes/TakesSurface.js';
import { buildPolymarketEventTakeComposeProps } from '#/controllers/openTakeCompose.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { buildOrbComposePayload } from '#/helpers/lpt1.js';
import {
    isLtp1PolymarketEventId,
    ltp1PolymarketEventEntityTag,
    type Ltp1PolymarketEventInput,
} from '#/helpers/ltp1/producers/polymarket.js';
import { ltp1PolymarketEventQueryFilter } from '#/helpers/ltp1/queries.js';
import { canonicalBetsEventBySlugQueryOptions } from '#/hooks/prediction/useBetsEventBySlug.js';
import { usePredictionReplyPosition } from '#/hooks/prediction/usePredictionReplyPosition.js';
import { useLocale } from '#/hooks/useLocale.js';

interface PredictionEventTakesProps {
    eventSlug: string;
}

/**
 * The Polymarket event Takes surface — the Polymarket flavour of
 * `TakesSurface`: one query for the event's LTP-1 entity tag or its legacy
 * `lpt1` item tag, the Polymarket badge family (whose pills read the event from
 * PredictionContext), and the FIFA-only World Cup interop tags (via `buildPolymarketEventTakeComposeProps`).
 */
export const PredictionEventTakes = memo<PredictionEventTakesProps>(function PredictionEventTakes({ eventSlug }) {
    const { event } = useContext(PredictionContext);
    // Pre-fetch the commenter's largest position in this event (NOT on click —
    // click must stay instant) so it can be attached to the published Take.
    // Shared with the post-detail page via `usePredictionReplyPosition`,
    // which also keeps the position fresh right after a trade via the wallet
    // `position-operation` event (stale-cache fix).
    const lpt1Position = usePredictionReplyPosition({ eventSlug, event });

    const ltp1Event = useMemo<Ltp1PolymarketEventInput | null>(() => {
        if (event?.platform !== PredictionPlatform.Polymarket || !isLtp1PolymarketEventId(event.id)) return null;
        return {
            eventId: event.id,
            slug: event.slug ?? eventSlug,
            title: event.title,
            icon: event.icon ?? event.image ?? '',
            version: event.markets[0]?.version ?? 'v1',
            gameId: event.sportData?.gameId ? String(event.sportData.gameId) : '',
        };
    }, [event, eventSlug]);

    // The page's event is in the viewer's language; the Take writes the source-language title and icon,
    // which every reader shows. Prefetched so the click stays instant; English pages already have it.
    const queryClient = useQueryClient();
    const isSourceLocale = useLocale() === Locale.en;
    useQuery({ ...canonicalBetsEventBySlugQueryOptions(eventSlug), enabled: !!ltp1Event && !isSourceLocale });
    const resolvePublishedEvent = async (): Promise<Ltp1PolymarketEventInput | null> => {
        if (!ltp1Event || isSourceLocale) return ltp1Event;
        const source = await queryClient.fetchQuery(canonicalBetsEventBySlugQueryOptions(eventSlug));
        if (source?.id !== ltp1Event.eventId) return ltp1Event;
        return { ...ltp1Event, title: source.title, icon: source.icon ?? source.image ?? ltp1Event.icon };
    };

    const eventId = ltp1Event?.eventId ?? null;
    const entityTag = useMemo(() => (eventId ? ltp1PolymarketEventEntityTag(eventId) : null), [eventId]);
    const queryFilter = useMemo(() => ltp1PolymarketEventQueryFilter(entityTag, eventSlug), [entityTag, eventSlug]);
    const markets = event?.markets;
    const target = useMemo(
        () => (eventId ? { type: 'polymarket-event' as const, eventId, markets } : undefined),
        [eventId, markets],
    );

    // The legacy position payload shared with the Take compose path, so a root
    // comment and a reply from the same author/event can't drift.
    const replyComposeOptions = useMemo(
        () => ({
            ...buildTakeReplyOptions(),
            ...buildOrbComposePayload({ eventSlug, position: lpt1Position, scope: 'reply' }),
        }),
        [eventSlug, lpt1Position],
    );

    return (
        <TakesSurface
            queryFilter={queryFilter}
            queryScopeKey={eventSlug}
            resolveComposeProps={() =>
                // Always publishes as the Firefly Social Account (postToFireflyLens,
                // dispatched from crossPost.ts on useFireflyLensAccount) — no account setup needed here.
                resolvePublishedEvent()
                    .then((publishedEvent) =>
                        buildPolymarketEventTakeComposeProps({
                            eventSlug,
                            event: publishedEvent,
                            position: lpt1Position ?? undefined,
                        }),
                    )
                    .catch((error) => {
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'PredictionEventTakes.resolveComposeProps',
                            eventSlug,
                        });
                        enqueueErrorMessage(t`Something went wrong. Please try again.`, { error });
                        return null;
                    })
            }
            replyComposeOptions={replyComposeOptions}
            target={target}
            filterSurface="prediction"
        />
    );
});
