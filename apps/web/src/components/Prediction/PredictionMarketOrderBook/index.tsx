'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { type MarketMessage, MarketsWebSocketProvider } from '@dimensiondev/polymarket/MarketsWebSocketProvider';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { Loading } from '@dimensiondev/ui/Loading';
import { skipToken, useQuery } from '@tanstack/react-query';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { OrderBookHeader } from '#/components/Prediction/PredictionMarketOrderBook/OrderBookHeader.js';
import { buildPolymarketOrderBookPresentation } from '#/components/Prediction/PredictionMarketOrderBook/orderBookPresentation.js';
import { OrderBookUI } from '#/components/Prediction/PredictionMarketOrderBook/OrderBookUI.js';
import { SPREAD_SETTING_OPTIONS } from '#/constants/bets.js';
import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { logger } from '#/libs/Logger.js';
import { formatPolymarketOrderBook, getBetsMarketOrderBook } from '#/providers/prediction/getBetsMarketOrderBook.js';
import type { BetsMarketDataForUI, BetsOrderBookItem, MarketOrderBookSpread } from '#/types/prediction.js';

interface PredictionMarketOrderBookProps {
    market: BetsMarketDataForUI;
    platform: PredictionPlatform;
}

interface LiveOrderBookSnapshot {
    asks: BetsOrderBookItem[];
    bids: BetsOrderBookItem[];
    receivedAt: number;
}

/** A WS book snapshot is trusted this long; past it the 10s poll takes over again (WS died / went quiet). */
const LIVE_ORDER_BOOK_FRESH_MS = 30_000;

export const PredictionMarketOrderBook = memo<PredictionMarketOrderBookProps>(function PredictionMarketOrderBook({
    market,
    platform,
}) {
    const [outcomeId, setOutcomeId] = useState(market.outcomes[0]?.id || '');
    const [spread, setSpread] = useState<MarketOrderBookSpread>(SPREAD_SETTING_OPTIONS[0]);
    const [liveBook, setLiveBook] = useState<LiveOrderBookSnapshot | null>(null);
    const [showFarOrders, setShowFarOrders] = useState(false);
    const lastPriceRef = useRef<HTMLDivElement>(null);

    // Live book refresh over the market WS channel. The 10s poll stays as backstop and
    // supplies lastPrice, spreads and spread-setting: Polymarket's WS book.last_trade_price
    // is market-level (whichever outcome traded last, not normalized to the subscribed
    // asset_id), so using it can show the opposite outcome's price under Trade Yes/No.
    useEffect(() => {
        setLiveBook(null);
        if (platform !== PredictionPlatform.Polymarket || !outcomeId) return;

        const provider = new MarketsWebSocketProvider(logger);
        const unsubscribe = provider.subscribeToMarket([outcomeId], (message?: MarketMessage) => {
            const book = Array.isArray(message)
                ? message.find(
                      (entry) =>
                          entry.event_type === 'book' &&
                          (!('asset_id' in entry) ||
                              typeof entry.asset_id !== 'string' ||
                              entry.asset_id === outcomeId),
                  )
                : undefined;
            if (!book) return;

            setLiveBook({
                asks: formatPolymarketOrderBook(book.asks),
                bids: formatPolymarketOrderBook(book.bids),
                receivedAt: Date.now(),
            });
        });

        return () => {
            unsubscribe();
            provider.close();
        };
    }, [platform, outcomeId]);

    const { data, isLoading, isFetching, isPending, error, refetch } = useQuery({
        queryKey: ['bets', 'market-order-book', platform, market.id, outcomeId],
        enabled: !!outcomeId,
        refetchInterval: 1000 * 10, // 10 seconds
        refetchOnWindowFocus: true,
        queryFn: !outcomeId
            ? skipToken
            : async ({ signal }) => {
                  return getBetsMarketOrderBook(platform, {
                      outcomeId,
                      signal,
                  });
              },
    });

    // A fresh WS snapshot wins over the poll for bids/asks; lastPrice, spreads and
    // spread-setting always come from the poll (per-token /last-price and /spreads).
    const displayData = useMemo(() => {
        if (!liveBook || Date.now() - liveBook.receivedAt > LIVE_ORDER_BOOK_FRESH_MS) return data;

        return {
            bids: liveBook.bids,
            asks: liveBook.asks,
            lastPrice: data?.lastPrice ?? null,
            spreads: data?.spreads ?? null,
            showSpreadSetting: data?.showSpreadSetting ?? false,
        };
    }, [data, liveBook]);

    const scrollToCenter = useCallback(() => {
        lastPriceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center', container: 'nearest' });
    }, []);

    const outcomeIndex = market.outcomes.findIndex((o) => o.id === outcomeId);
    const outcome = market.outcomes[outcomeIndex];
    const [, handlePriceClick] = useAsyncFn(
        async (price: number) => {
            const slug = outcome?.slug || market.slug;
            const effectiveOutcome = outcome?.slug ? 0 : outcomeIndex;
            if (outcomeIndex === -1 || !slug) return;
            await openPredictionPage(slug, {
                outcome: effectiveOutcome,
                limitPrice: price,
                type: 'limit',
            });
        },
        [outcomeIndex, market.slug, outcome?.slug],
    );

    const { asks, bids, farOrderCount } = useMemo(() => {
        const validSpread = displayData?.showSpreadSetting ? spread : SPREAD_SETTING_OPTIONS[0];

        return buildPolymarketOrderBookPresentation(displayData?.asks || [], displayData?.bids || [], validSpread, {
            hideFarOrders: !showFarOrders,
        });
    }, [displayData?.asks, displayData?.bids, spread, displayData?.showSpreadSetting, showFarOrders]);

    return (
        <div>
            <OrderBookHeader
                spread={spread}
                market={market}
                outcomeId={outcomeId}
                loading={isFetching || (isPending && !liveBook)}
                showSpreadSetting={displayData?.showSpreadSetting ?? false}
                onRefresh={refetch}
                onSpreadChange={setSpread}
                onScrollToCenter={scrollToCenter}
                onOutcomeChange={setOutcomeId}
            />
            {isLoading || (isPending && !liveBook) ? (
                <Loading minHeight={110} />
            ) : error ? (
                <LoadErrorFallback size="sm" fill className="h-[110px]" onRetry={() => void refetch()} />
            ) : (
                <OrderBookUI
                    bids={bids}
                    asks={asks}
                    ref={lastPriceRef}
                    lastPrice={displayData?.lastPrice ?? null}
                    spreads={displayData?.spreads ?? null}
                    farOrderCount={farOrderCount}
                    showFarOrders={showFarOrders}
                    onToggleFarOrders={() => setShowFarOrders((show) => !show)}
                    onPriceClick={handlePriceClick}
                />
            )}
        </div>
    );
});
