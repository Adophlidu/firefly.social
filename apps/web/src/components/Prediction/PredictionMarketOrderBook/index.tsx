'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { type MarketMessage, MarketsWebSocketProvider } from '@dimensiondev/polymarket/MarketsWebSocketProvider';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { Trans } from '@lingui/react/macro';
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
    lastPrice: number | null;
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

    // FW-8114: live book refresh over the market WS channel. The subscription watches a
    // single asset, so the first `book` event in a message is the selected outcome's
    // snapshot. The 10s poll stays as backstop and still supplies spreads/spread-setting,
    // which the WS book event doesn't carry.
    useEffect(() => {
        setLiveBook(null);
        if (platform !== PredictionPlatform.Polymarket || !outcomeId) return;

        const provider = new MarketsWebSocketProvider(logger);
        const unsubscribe = provider.subscribeToMarket([outcomeId], (message?: MarketMessage) => {
            const book = Array.isArray(message) ? message.find((entry) => entry.event_type === 'book') : undefined;
            if (!book) return;

            const lastTradePrice = Number(book.last_trade_price);
            setLiveBook({
                asks: formatPolymarketOrderBook(book.asks),
                bids: formatPolymarketOrderBook(book.bids),
                lastPrice: Number.isFinite(lastTradePrice) ? lastTradePrice : null,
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

    // A fresh WS snapshot wins over the poll (both the initial fetch and later ticks);
    // spreads / spread-setting always come from the poll.
    const displayData = useMemo(() => {
        if (!liveBook || Date.now() - liveBook.receivedAt > LIVE_ORDER_BOOK_FRESH_MS) return data;

        return {
            bids: liveBook.bids,
            asks: liveBook.asks,
            lastPrice: liveBook.lastPrice ?? data?.lastPrice ?? null,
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
                <div className="flex h-[110px] items-center justify-center">
                    <ClickableButton
                        className="text-sm font-medium text-second hover:underline"
                        onClick={() => refetch()}
                    >
                        <Trans>Retry</Trans>
                    </ClickableButton>
                </div>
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
