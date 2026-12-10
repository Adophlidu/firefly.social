'use client';

import { resolveCoinStatic } from '@dimensiondev/perps-core';
import { usePerpsMarkets } from '@dimensiondev/perps-react';
import { Loading } from '@dimensiondev/ui/Loading';
import { memo, Suspense, useMemo } from 'react';

import { usePerpsReplyPosition } from '#/components/Perps/hooks/usePerpsReplyPosition.js';
import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { TakesSurface, type TakesSurfaceProps } from '#/components/Takes/TakesSurface.js';
import { buildTakeComposeProps } from '#/controllers/openTakeCompose.js';
import { ltp1PerpsEntityTag } from '#/helpers/ltp1/producers/perps.js';
import { ltp1PerpsQueryFilter } from '#/helpers/ltp1/queries.js';
import type { Ltp1PerpsPosition } from '#/helpers/takes/fireflyPosition.js';
import { buildLtp1PerpsTakePayload } from '#/helpers/takes/takePayloads.js';

interface PerpsTakesProps {
    /** Raw Hyperliquid coin name ("BTC") — names the market in the envelope + position pill. */
    coin: string;
    /** Optional scrollable container when rendered inside a fixed-height side panel. */
    scrollParent?: HTMLElement | null;
    /** Layout density of the surface (`TakesSurface`). */
    density?: TakesSurfaceProps['density'];
}

/**
 * The perps Takes surface: the market-scoped Take (LTP-1) feed — the market
 * entity digest or the raw coin entity tag Android writes — plus the perps position
 * pill on comments whose author holds the market. Renders with or without a
 * connected wallet; only the position badge needs one. Both the entity digest
 * and the envelope's market id need the coin's global asset index, so the section
 * waits for the shared markets query (cold load only).
 */
export const PerpsTakes = memo(function PerpsTakes({ coin, scrollParent, density }: PerpsTakesProps) {
    const position = usePerpsReplyPosition(coin);
    const markets = usePerpsMarkets();

    const assetIndex = useMemo(
        () => (markets.data ? (resolveCoinStatic(markets.data, coin)?.hlCoinIndex ?? null) : null),
        [coin, markets.data],
    );
    if (assetIndex === null) return <Loading />;

    return (
        <Suspense fallback={<Loading />}>
            <PerpsTakesSection
                coin={coin}
                assetIndex={assetIndex}
                position={position}
                scrollParent={scrollParent}
                density={density}
            />
        </Suspense>
    );
});

const PerpsTakesSection = memo(function PerpsTakesSection({
    coin,
    assetIndex,
    position,
    scrollParent,
    density,
}: {
    coin: string;
    assetIndex: number;
    position: Ltp1PerpsPosition | null;
    scrollParent?: HTMLElement | null;
    density?: TakesSurfaceProps['density'];
}) {
    const entityTag = useMemo(() => ltp1PerpsEntityTag(assetIndex), [assetIndex]);
    const queryFilter = useMemo(() => ltp1PerpsQueryFilter(entityTag, coin), [entityTag, coin]);
    const target = useMemo(() => ({ type: 'perps-market' as const, coin }), [coin]);

    // Replies carry the replier's position snapshot only — no LTP-1 tags — so a
    // reply never matches the market's tag query and always nests under its parent.
    const replyComposeOptions = useMemo(() => buildTakeReplyOptions(position), [position]);
    const composeProps = useMemo(
        () =>
            buildTakeComposeProps({
                ...buildLtp1PerpsTakePayload({ coin, assetIndex, position, entityTag }),
                channel: null,
            }),
        [coin, assetIndex, position, entityTag],
    );

    return (
        <TakesSurface
            queryFilter={queryFilter}
            queryScopeKey={`perps:${coin}`}
            composeProps={composeProps}
            target={target}
            filterSurface="perps"
            replyComposeOptions={replyComposeOptions}
            scrollParent={scrollParent}
            density={density}
        />
    );
});
