'use client';

import { PolymarketBetType, PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { BetItem } from '#/components/BetItem.js';
import { PredictionActivityTxType } from '#/components/Prediction/PredictionActivityTxType.js';
import { PredictionEventImage } from '#/components/Prediction/PredictionEventImage.js';
import { TakeTradeAction, TakeTraderRow } from '#/components/Takes/TakeTraderRow.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useBetsEventBySlug } from '#/hooks/prediction/useBetsEventBySlug.js';

type PolymarketMarketContext = Extract<Ltp1Context, { type: 'polymarket-market' }>;
type PolymarketTradeContext = Extract<Ltp1Context, { type: 'polymarket-trade' }>;

/** The event detail fetch accepts a slug or the numeric event id; the slug is optional in the context. */
function eventKey(market: PolymarketMarketContext['market']) {
    return market.slug || market.id;
}

/** The slim prediction market card of the activity cells, for the live event; nothing until it loads. */
export const TakePolymarketMarketCard = memo(function TakePolymarketMarketCard({
    context,
}: {
    context: PolymarketMarketContext;
}) {
    const event = useBetsEventBySlug(eventKey(context.market));
    if (!event) return null;

    return (
        <div onClick={stopPropagation} data-testid="take-card-polymarket-market">
            <BetItem event={event} platform={event.platform} openLinkInNewTab={false} />
        </div>
    );
});

/** A quoted Polymarket trade: trader row, "[Bought] $500.20 [Yes] at 50¢" and the market title chip. */
export const TakePolymarketTradeCard = memo(function TakePolymarketTradeCard({
    context,
}: {
    context: PolymarketTradeContext;
}) {
    const { market, trade } = context;
    const slug = eventKey(market);
    const event = useBetsEventBySlug(slug);
    const tradedMarket = event?.markets.find((item) => item.conditionId === trade.conditionId);
    const isResolved = !!tradedMarket?.isResolved;
    const eventHref = RouteResolver.betsEventDetail(PredictionPlatform.Polymarket, slug);

    const [{ loading }, handleTrade] = useAsyncFn(async () => {
        if (!tradedMarket) return;
        await openPredictionPage(tradedMarket.slug || slug, {
            outcome: trade.outcomeIndex,
            conditionId: trade.conditionId,
            eventSlug: event?.slug || slug,
        });
    }, [tradedMarket, slug, trade.outcomeIndex, trade.conditionId, event?.slug]);

    const isYes = trade.outcomeIndex === 0;
    const action = isResolved ? (
        <TakeTradeAction href={eventHref} testId="take-card-action">
            <Trans>View Details</Trans>
        </TakeTradeAction>
    ) : tradedMarket ? (
        <TakeTradeAction onClick={handleTrade} loading={loading} testId="take-card-action">
            <Trans>Trade</Trans>
        </TakeTradeAction>
    ) : (
        // The live market has not loaded (or no longer lists this condition): open the event.
        <TakeTradeAction href={eventHref} testId="take-card-action">
            <Trans>Trade</Trans>
        </TakeTradeAction>
    );

    return (
        <div className="flex flex-col gap-1.5" data-testid="take-card-polymarket-trade">
            <TakeTraderRow
                wallet={trade.proxyWallet}
                creatorIdentities={context.creatorIdentities}
                time={trade.timestamp}
                platformIcon={<PredictionPlatformIcon platform={PredictionPlatform.Polymarket} size={15} />}
                action={action}
            />
            <PredictionActivityTxType
                type={trade.side.toLowerCase() === 'sell' ? PolymarketBetType.Sell : PolymarketBetType.Buy}
                usdcSize={String(trade.size * trade.price)}
                price={String(trade.price)}
                outcome={
                    <span
                        className={cn(
                            'inline-flex h-6 items-center rounded-lg px-2 align-middle text-sm font-medium',
                            isYes ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger',
                        )}
                    >
                        {trade.outcome}
                    </span>
                }
            />
            {market.title ? (
                <span className="inline-flex h-7 max-w-full items-center gap-1 self-start rounded-full bg-bg py-1 pl-1 pr-2 text-sm text-lightMain">
                    <PredictionEventImage
                        platform={PredictionPlatform.Polymarket}
                        src={market.icon || trade.icon}
                        alt={market.title}
                        width={20}
                        height={20}
                        className="size-5 shrink-0 rounded-full"
                    />
                    <span className="truncate">{market.title}</span>
                </span>
            ) : null}
        </div>
    );
});
