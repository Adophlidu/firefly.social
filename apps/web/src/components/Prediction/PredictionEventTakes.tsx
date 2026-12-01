'use client';

import { Locale, PredictionPlatform } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';
import { memo, useContext, useMemo } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { TakesSurface } from '#/components/Takes/TakesSurface.js';
import { buildPolymarketEventTakeComposeProps } from '#/controllers/openTakeCompose.js';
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
    onSent?: () => void;
}

/**
 * The Polymarket event Takes surface — the Polymarket flavour of
 * `TakesSurface`: one query for the event's LTP-1 entity tag or its legacy
 * `lpt1` item tag, the Polymarket badge family (whose pills read the event from
 * PredictionContext), and the FIFA-only World Cup interop tags (via `buildPolymarketEventTakeComposeProps`).
 */
export const PredictionEventTakes = memo<PredictionEventTakesProps>(function PredictionEventTakes({
    eventSlug,
    onSent,
}) {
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
    // which every reader shows. English pages already have it; elsewhere the draft picks it up once loaded.
    const isSourceLocale = useLocale() === Locale.en;
    const { data: sourceEvent } = useQuery({
        ...canonicalBetsEventBySlugQueryOptions(eventSlug),
        enabled: !!ltp1Event && !isSourceLocale,
    });
    const publishedEvent = useMemo<Ltp1PolymarketEventInput | null>(() => {
        if (!ltp1Event || isSourceLocale || sourceEvent?.id !== ltp1Event.eventId) return ltp1Event;
        return {
            ...ltp1Event,
            title: sourceEvent.title,
            icon: sourceEvent.icon ?? sourceEvent.image ?? ltp1Event.icon,
        };
    }, [ltp1Event, isSourceLocale, sourceEvent]);
    // Always publishes as the Firefly Social Account (postToFireflyLens,
    // dispatched from crossPost.ts on useFireflyLensAccount) — no account setup needed here.
    const composeProps = useMemo(
        () =>
            buildPolymarketEventTakeComposeProps({
                eventSlug,
                event: publishedEvent,
                position: lpt1Position ?? undefined,
            }),
        [eventSlug, publishedEvent, lpt1Position],
    );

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
            composeProps={composeProps}
            replyComposeOptions={replyComposeOptions}
            target={target}
            filterSurface="prediction"
            onSent={onSent}
        />
    );
});
