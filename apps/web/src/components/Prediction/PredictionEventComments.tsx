'use client';

import { memo, useContext, useMemo } from 'react';

import { OrbCommentsSection } from '#/components/Posts/OrbCommentsSection.js';
import { PositionBadge } from '#/components/Posts/PositionBadge.js';
import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { openOrbCommentCompose } from '#/controllers/openOrbCommentCompose.js';
import { buildOrbComposePayload, lpt1EventQueryTags } from '#/helpers/lpt1.js';
import { resolvePositionDisplayContext } from '#/helpers/prediction/lpt1PositionDisplay.js';
import { useOrbReplyPosition } from '#/hooks/prediction/useOrbReplyPosition.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { SportTeam } from '#/types/prediction.js';

interface PredictionEventCommentsProps {
    eventSlug: string;
}

/**
 * The Polymarket event Comments tab — the Polymarket flavour of
 * `OrbCommentsSection`: the event-scoped legacy-`lpt1` query, the prediction
 * `PositionBadge` resolved from PredictionContext, and the FIFA-only World Cup
 * channel/interop tags (via `openOrbCommentCompose`).
 */
export const PredictionEventComments = memo<PredictionEventCommentsProps>(function PredictionEventComments({
    eventSlug,
}) {
    const { event } = useContext(PredictionContext);
    const teams = useMemo<[SportTeam?, SportTeam?]>(
        () => [event?.sportData?.homeTeam, event?.sportData?.awayTeam],
        [event?.sportData?.homeTeam, event?.sportData?.awayTeam],
    );

    // Pre-fetch the commenter's largest position in this event (NOT on click —
    // click must stay instant) so it can be attached to the published Orb comment.
    // Shared with the post-detail page via `useOrbReplyPosition`,
    // which also keeps the position fresh right after a trade via the wallet
    // `position-operation` event (stale-cache fix).
    const lpt1Position = useOrbReplyPosition({ eventSlug, event });

    // The badge resolves its market title + outcome label from the event's markets.
    const renderBadge = (post: Post) => {
        const { marketTitle, outcomeLabel } = resolvePositionDisplayContext(post, event?.markets);
        return <PositionBadge post={post} teams={teams} marketTitle={marketTitle} outcomeLabel={outcomeLabel} />;
    };

    // Same reply payload the cell built internally before the section extraction,
    // so a root comment and a reply from the same author/event can't drift.
    const replyComposeOptions = useMemo(
        () => ({
            ...buildOrbComposePayload({ eventSlug, position: lpt1Position, scope: 'reply' }),
            lockThread: true,
            useFireflyLensAccount: true,
        }),
        [eventSlug, lpt1Position],
    );

    return (
        <OrbCommentsSection
            queryTags={lpt1EventQueryTags(eventSlug)}
            queryScopeKey={eventSlug}
            openCompose={() => {
                // Always publishes as the Firefly Social Account (postToFireflyLens,
                // dispatched from crossPost.ts on useFireflyLensAccount) — no account setup needed here.
                openOrbCommentCompose({ eventSlug, position: lpt1Position ?? undefined });
            }}
            renderBadge={renderBadge}
            replyComposeOptions={() => replyComposeOptions}
            teams={teams}
        />
    );
});
