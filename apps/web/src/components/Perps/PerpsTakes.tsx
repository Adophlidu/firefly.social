'use client';

import { resolveCoinStatic } from '@dimensiondev/perps-core';
import { usePerpsMarkets } from '@dimensiondev/perps-react';
import { Loading } from '@dimensiondev/ui/Loading';
import { useSuspenseQuery } from '@tanstack/react-query';
import { memo, Suspense, useMemo } from 'react';

import { usePerpsReplyPosition } from '#/components/Perps/hooks/usePerpsReplyPosition.js';
import { PerpsPositionBadge } from '#/components/Posts/PerpsPositionBadge.js';
import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { TakesSurface } from '#/components/Takes/TakesSurface.js';
import { openTakeCompose } from '#/controllers/openTakeCompose.js';
import { buildLtp1PerpsTakePayload, ltp1PerpsEntityTag, type Ltp1PerpsPosition } from '#/helpers/ltp1.js';
import { ltp1PerpsQueryFilter } from '#/helpers/ltp1Queries.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';

interface PerpsTakesProps {
    /** Raw Hyperliquid coin name ("BTC") — names the market in the envelope + position pill. */
    coin: string;
}

/**
 * The perps Takes surface: the market-scoped Take (LTP-1) feed — the market
 * entity digest or the raw coin entity tag Android writes — plus the perps position
 * pill on comments whose author holds the market. Renders with or without a
 * connected wallet; only the position badge needs one. Both the entity digest
 * and the envelope's market id need the coin's global asset index, so the section
 * waits for the shared markets query (cold load only).
 */
export const PerpsTakes = memo(function PerpsTakes({ coin }: PerpsTakesProps) {
    const position = usePerpsReplyPosition(coin);
    const markets = usePerpsMarkets();

    const assetIndex = useMemo(
        () => (markets.data ? (resolveCoinStatic(markets.data, coin)?.hlCoinIndex ?? null) : null),
        [coin, markets.data],
    );
    if (assetIndex === null) return <Loading />;

    return (
        <Suspense fallback={<Loading />}>
            <PerpsTakesSection coin={coin} assetIndex={assetIndex} position={position} />
        </Suspense>
    );
});

const PerpsTakesSection = memo(function PerpsTakesSection({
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
        queryKey: takeQueryKeys.perpsEntityDigest(assetIndex),
        queryFn: () => ltp1PerpsEntityTag(assetIndex),
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
    });

    // Replies carry the replier's position snapshot only — no LTP-1 tags — so a
    // reply never matches the market's tag query and always nests under its parent.
    const replyComposeOptions = useMemo(() => buildTakeReplyOptions(position), [position]);

    return (
        <TakesSurface
            queryFilter={ltp1PerpsQueryFilter(entityTag, coin)}
            queryScopeKey={`perps:${coin}`}
            openCompose={() => {
                openTakeCompose({
                    ...buildLtp1PerpsTakePayload({ coin, assetIndex, position, entityTag }),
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
