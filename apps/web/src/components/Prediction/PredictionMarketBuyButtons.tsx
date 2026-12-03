'use client';

import { PredictionPlatform, Source } from '@dimensiondev/enums';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { AnimatedText } from '@dimensiondev/ui/AnimatedText';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { isUndefined, last } from 'lodash-es';
import { memo, use, useMemo } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { STALE_TIMES } from '#/constants/query.js';
import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { formatBuyButtonAsk } from '#/helpers/polymarket.js';
import { getPolymarketOrderBooks } from '#/providers/firefly/prediction/getPolymarketOrderBook.js';
import { capturePolymarketOrderClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

interface PredictionMarketBuyButtonsProps {
    market: BetsMarketDataForUI;
    platform: PredictionPlatform;
    size?: 'default' | 'large';
    autoRefreshPrice?: boolean;
    showPrice?: boolean;
    className?: string;
    source?: string;
}

export const PredictionMarketBuyButtons = memo<PredictionMarketBuyButtonsProps>(function PredictionMarketBuyButtons({
    market: marketInProps,
    platform,
    size = 'default',
    showPrice = false,
    className,
    source,
}) {
    const { market: marketInContext } = use(PredictionContext);

    const selected = marketInContext?.id === marketInProps.id;
    const market = selected ? marketInContext : marketInProps;

    const { data: orderBooks } = useQuery({
        queryKey: [Source.Prediction, 'order-book', market.id],
        enabled: platform === PredictionPlatform.Polymarket && selected,
        staleTime: STALE_TIMES.MINUTE_30,

        queryFn: async ({ signal }) => {
            const outcomeIds = market.outcomes.map((o) => o.id);
            if (!outcomeIds.length) return null;

            return getPolymarketOrderBooks(outcomeIds, signal);
        },
    });

    const outcomes = useMemo(() => {
        return market.outcomes.map((outcome) => {
            const price = !Number.isNaN(+outcome.price) ? Number.parseFloat(outcome.price) : 0;
            const orderBook = orderBooks?.find((book) => book.asset_id === outcome.id);
            const orderBookPrice = !!orderBook && !orderBook.asks.length ? '0' : last(orderBook?.asks)?.price;
            // Show each token's live order-book ask (Yes = bestAsk, No = 1 - bestBid), set on
            // the outcome by formatPolymarketEvent and refreshed for the opened market via the
            // market websocket (PredictionContext). Fall back to the per-outcome order-book
            // fetch when Gamma omits an ask, then to the mid price as a last resort.
            const bestPrice = !isUndefined(outcome.bestAsk)
                ? !Number.isNaN(+outcome.bestAsk)
                    ? Number.parseFloat(outcome.bestAsk)
                    : price
                : !isUndefined(orderBookPrice)
                  ? Number.parseFloat(orderBookPrice)
                  : price;

            return { ...outcome, displayPrice: bestPrice };
        });
    }, [market.outcomes, orderBooks]);

    if (!outcomes.length) return null;

    const isLarge = size === 'large';

    return (
        <div className={cn('flex', isLarge ? 'gap-4' : 'gap-2', className)}>
            {outcomes.map((outcome, i) => {
                const isYes = i === 0;
                return (
                    <ActionButton
                        key={`${outcome.id}-${i}`}
                        variant={isYes ? (isLarge ? 'success' : 'successSoft') : isLarge ? 'danger' : 'dangerSoft'}
                        size={isLarge ? 'lg' : 'sm'}
                        className="min-w-0 flex-1 shrink-0 truncate px-3 hover:opacity-80"
                        data-prevent-progress
                        onClick={() => {
                            if (market.slug) {
                                capturePolymarketOrderClick(market.slug, i, source);
                                openPredictionPage(market.slug, { outcome: i });
                            }
                        }}
                    >
                        {showPrice ? (
                            <Trans>
                                <span className="min-w-0 truncate">Buy {outcome.label}</span>
                                <AnimatedText className="shrink-0" text={formatBuyButtonAsk(outcome.displayPrice)} />
                            </Trans>
                        ) : (
                            <Trans>Buy {outcome.label}</Trans>
                        )}
                    </ActionButton>
                );
            })}
        </div>
    );
});
