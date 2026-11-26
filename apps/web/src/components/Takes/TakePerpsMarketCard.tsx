'use client';

import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { fetchPerpsCard } from '@dimensiondev/ui/perpsCardFetch';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import {
    toPerpsCoinDisplayName,
    toPerpsMarketDisplayName,
    toPerpsMarketPath,
} from '#/components/Perps/marketSelection.js';
import { STALE_TIMES } from '#/constants/query.js';
import { dynamic } from '#/esm/dynamic.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import { toPerpsSparklineRecords } from '#/helpers/takes/take.js';
import { postHyperliquidInfo } from '#/services/postHyperliquidInfo.js';

// Same lazy recharts split as the token embed card.
const SimplePriceChart = dynamic(
    () => import('#/components/PriceChart/SimplePriceChart.js').then((m) => m.SimplePriceChart),
    { ssr: false },
);

type PerpsMarketContext = Extract<Ltp1Context, { type: 'hyperliquid-perp-market' }>;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A quoted Hyperliquid market: coin, max leverage, 24h volume, 24h change, mark
 * price and a 24h sparkline, with `Open` to the perps page. Market numbers come
 * from Hyperliquid's public info API (`fetchPerpsCard`, as the token page's perps
 * buttons use); the card renders nothing until they load.
 */
export const TakePerpsMarketCard = memo(function TakePerpsMarketCard({ context }: { context: PerpsMarketContext }) {
    const { coin } = context;
    const { data: market } = useQuery({
        queryKey: ['token-perps-market', coin],
        queryFn: ({ signal }) => fetchPerpsCard({ coin }, signal),
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const { data: records } = useQuery({
        queryKey: takeQueryKeys.perpsSparkline(coin),
        queryFn: async () => {
            const now = Date.now();
            const candles = await postHyperliquidInfo<Array<{ t: number; c: string }>>({
                type: 'candleSnapshot',
                req: { coin, interval: '1h', startTime: now - DAY_MS, endTime: now },
            });
            return toPerpsSparklineRecords(candles);
        },
        staleTime: STALE_TIMES.MINUTE_5,
    });

    if (!market) return null;

    const tradePath = toPerpsMarketPath(coin);
    const change = market.changePercent24h;
    const isUp = (change ?? 0) >= 0;

    return (
        <Link
            href={tradePath}
            onClick={stopPropagation}
            className="flex flex-col gap-1 rounded-2xl bg-bg px-3 py-2 hover:bg-lightBg"
            data-testid="take-card-perps-market"
        >
            <div className="flex h-9 items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                    <PerpsCoinIcon coin={coin} name={toPerpsCoinDisplayName(coin)} size={30} />
                    <span className="truncate text-lg font-bold leading-[22px] text-main">
                        {toPerpsMarketDisplayName(coin)}
                    </span>
                    {market.maxLeverage ? <Badge className="shrink-0">{market.maxLeverage}x</Badge> : null}
                </div>
                <span className="shrink-0 rounded-full bg-main px-3 py-2 text-xs font-bold leading-4 text-primaryBottom">
                    <Trans comment="Opens the perps trading page of a market">Open</Trans>
                </span>
            </div>
            <div className="flex items-center gap-4">
                {/* The figures never wrap; the chart gives way on narrow cards. */}
                <div className="flex flex-1 flex-col gap-1">
                    <div className="flex items-center gap-1 whitespace-nowrap leading-[22px]">
                        <span className="text-2xl font-bold text-main">
                            {market.volume24hUsd !== undefined ? `$${formatMarketCap(market.volume24hUsd)}` : '--'}
                        </span>
                        <span className="text-medium text-second">
                            <Trans>24h Vol</Trans>
                        </span>
                    </div>
                    <div className="flex items-center gap-1 whitespace-nowrap">
                        <ChevronUpIcon
                            width={16}
                            height={16}
                            className={cn('shrink-0', isUp ? 'text-success' : 'rotate-180 text-danger')}
                        />
                        <span className={cn('text-xs leading-4', isUp ? 'text-success' : 'text-danger')}>
                            {change !== undefined ? `${Math.abs(change).toFixed(1)}%` : '--'}
                        </span>
                        <span className="text-medium leading-[22px] text-second">
                            <Trans comment="Before the current mark price of a perps market">today Mark</Trans>
                        </span>
                        <span className="text-medium font-bold leading-[22px] text-main">
                            {market.markPriceUsd !== undefined ? `$${formatPrice(market.markPriceUsd)}` : '--'}
                        </span>
                    </div>
                </div>
                <div className="h-12 w-[120px] min-w-0 md:w-[180px]">
                    {records?.length ? <SimplePriceChart records={records} className="size-full" /> : null}
                </div>
            </div>
        </Link>
    );
});
