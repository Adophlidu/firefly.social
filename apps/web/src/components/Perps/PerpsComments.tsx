'use client';

import { resolveCoinStatic } from '@dimensiondev/perps-core';
import { usePerpsMarkets } from '@dimensiondev/perps-react';
import { Loading } from '@dimensiondev/ui/Loading';
import { useSuspenseQuery } from '@tanstack/react-query';
import { memo, Suspense, useMemo } from 'react';

import { usePerpsReplyPosition } from '#/components/Perps/hooks/usePerpsReplyPosition.js';
import { OrbCommentsSection } from '#/components/Posts/OrbCommentsSection.js';
import { PerpsPositionBadge } from '#/components/Posts/PerpsPositionBadge.js';
import { openCommentCompose } from '#/controllers/openOrbCommentCompose.js';
import {
    buildLtp1PerpsCommentPayload,
    fireflyPositionAttribute,
    ltp1PerpsEntityTag,
    type Ltp1PerpsPosition,
} from '#/helpers/ltp1.js';
import { ltp1PerpsQueryFilter } from '#/helpers/ltp1Queries.js';

interface PerpsCommentsProps {
    /** Raw Hyperliquid coin name ("BTC") — names the market in the envelope + position pill. */
    coin: string;
}

/**
 * The perps Comments tab: the market-scoped Orb (LTP-1) feed — the market
 * entity digest or the raw coin entity tag Android writes — plus the perps position
 * pill on comments whose author holds the market. Renders with or without a
 * connected wallet; only the position badge needs one. Both the entity digest
 * and the envelope's market id need the coin's global asset index, so the section
 * waits for the shared markets query (cold load only).
 */
export const PerpsComments = memo(function PerpsComments({ coin }: PerpsCommentsProps) {
    const position = usePerpsReplyPosition(coin);
    const markets = usePerpsMarkets();

    const assetIndex = useMemo(
        () => (markets.data ? (resolveCoinStatic(markets.data, coin)?.hlCoinIndex ?? null) : null),
        [coin, markets.data],
    );
    if (assetIndex === null) return <Loading />;

    return (
        <Suspense fallback={<Loading />}>
            <PerpsCommentsSection coin={coin} assetIndex={assetIndex} position={position} />
        </Suspense>
    );
});

const PerpsCommentsSection = memo(function PerpsCommentsSection({
    coin,
    assetIndex,
    position,
}: {
    coin: string;
    assetIndex: number;
    position: Ltp1PerpsPosition | null;
}) {
    // SHA-256 via Web Crypto; the digest is deterministic per market, so cache
    // it forever instead of re-hashing on every visit.
    const { data: entityTag } = useSuspenseQuery({
        queryKey: ['ltp1-perps-entity-digest', assetIndex],
        queryFn: () => ltp1PerpsEntityTag(assetIndex),
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
    });

    // Replies carry the replier's position snapshot only — no LTP-1 tags — so a
    // reply never matches the market's tag query and always nests under its parent.
    const replyComposeOptions = useMemo(
        () => ({
            lpt1Tags: [],
            lpt1Attributes: position ? [fireflyPositionAttribute(position)] : undefined,
            lockThread: true,
            useFireflyLensAccount: true,
        }),
        [position],
    );

    return (
        <OrbCommentsSection
            queryFilter={ltp1PerpsQueryFilter(entityTag, coin)}
            queryScopeKey={`perps:${coin}`}
            openCompose={() => {
                openCommentCompose({
                    ...buildLtp1PerpsCommentPayload({ coin, assetIndex, position, entityTag }),
                    channel: null,
                });
            }}
            renderBadge={(post) => <PerpsPositionBadge post={post} />}
            target={{ type: 'perps-market', coin }}
            filterSurface="perps"
            replyComposeOptions={() => replyComposeOptions}
        />
    );
});
