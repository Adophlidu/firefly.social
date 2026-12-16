'use client';

import { formatPerpsPrice, formatPerpsSize } from '@dimensiondev/perps-core/utils';
import { Badge } from '@dimensiondev/ui/Badge';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Switch } from '@dimensiondev/ui/Switch';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import dayjs from 'dayjs';
import { memo, useMemo, useState } from 'react';

import { type PerpsRecentTrade, usePerpsRecentTrades } from '#/components/Perps/hooks/usePerpsRecentTrades.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { fetchPerpsLeaderboard, PERPS_LEADERBOARD_STALE_MS } from '#/components/Perps/perpsLeaderboardQuery.js';
import { formatPerpsCompactNumber, formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsShowMoreButton } from '#/components/Perps/PerpsShowMoreButton.js';
import { PerpsTraderIdentity } from '#/components/Perps/PerpsTraderIdentity.js';
import { Link } from '#/esm/Link.js';
import { buildPerpsLeaderboardRankIndex } from '#/helpers/perps/buildPerpsLeaderboardRankIndex.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface Props {
    coin: string;
    szDecimals?: number;
    enabled: boolean;
    /** Lists this many trades and grows on request, for a panel that scrolls with the page. */
    pageSize?: number;
}

export interface PerpsTradesRatio {
    buyPercent: number;
    sellPercent: number;
    buyVolume: number;
    sellVolume: number;
    buyCount: number;
    sellCount: number;
}

export function computePerpsTradesRatio(trades: PerpsRecentTrade[]): PerpsTradesRatio | null {
    if (!trades.length) return null;

    let buyVolume = 0;
    let sellVolume = 0;
    let buyCount = 0;
    let sellCount = 0;

    for (const trade of trades) {
        const notional = Number(trade.px) * Number(trade.sz);
        const weight = Number.isFinite(notional) && notional > 0 ? notional : 0;
        if (trade.side === 'B') {
            buyVolume += weight;
            buyCount += 1;
        } else {
            sellVolume += weight;
            sellCount += 1;
        }
    }

    const totalVolume = buyVolume + sellVolume;
    const totalCount = buyCount + sellCount;
    const rawBuyRatio = totalVolume > 0 ? buyVolume / totalVolume : totalCount > 0 ? buyCount / totalCount : 0.5;
    // A side that traded never reads 0%: a few small buys against one large sell still show as 1%.
    const rounded = Math.round(rawBuyRatio * 100);
    const buyPercent = rounded === 0 && buyCount > 0 ? 1 : rounded === 100 && sellCount > 0 ? 99 : rounded;
    const sellPercent = 100 - buyPercent;

    return {
        buyPercent,
        sellPercent,
        buyVolume,
        sellVolume,
        buyCount,
        sellCount,
    };
}

/**
 * A trade at or above this notional is a whale trade: it is marked in the tape and its taker is
 * looked up as a person. Smaller takers only get a name when they are on the leaderboard, so the
 * tape does not send a profile lookup for every fill.
 */
const PERPS_WHALE_TRADE_USD = 50_000;

function getTradeNotional(trade: PerpsRecentTrade) {
    const notional = Number(trade.px) * Number(trade.sz);
    return Number.isFinite(notional) ? notional : 0;
}

const SKELETON_KEYS = ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr5', 'tr6', 'tr7'] as const;

const TradeRow = memo(function TradeRow({
    trade,
    coinDisplayName,
    szDecimals,
    takerRank,
}: {
    trade: PerpsRecentTrade;
    coinDisplayName: string;
    szDecimals?: number;
    /** The taker's place on the cached leaderboard; a number, so the memo holds while the tape moves. */
    takerRank?: number;
}) {
    const isBuy = trade.side === 'B';
    const priceText = szDecimals === undefined ? trade.px : formatPerpsPrice(trade.px, szDecimals);
    const sizeText = szDecimals === undefined ? trade.sz : formatPerpsSize(trade.sz, szDecimals);
    const notional = new BigNumber(trade.px).multipliedBy(trade.sz);
    const notionalText = notional.isFinite() ? formatPerpsMarketUsd(notional).display : undefined;
    const taker = trade.users?.[1];
    const timeText = dayjs(trade.time).format('HH:mm:ss');
    const isWhale = notional.isFinite() && notional.gte(PERPS_WHALE_TRADE_USD);
    const showTakerIdentity = !!taker && (isWhale || takerRank !== undefined);

    return (
        <div className="flex flex-col gap-0.5 px-3 py-1.5 text-xs leading-4">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 tabular-nums">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cn('font-semibold', isBuy ? 'text-success' : 'text-fail')}>
                        {isBuy ? <Trans>Buy</Trans> : <Trans>Sell</Trans>}
                    </span>
                    <span className="font-semibold text-main">${priceText}</span>
                    {isWhale ? (
                        <Badge tone="warn" size="sm">
                            <Trans>Whale</Trans>
                        </Badge>
                    ) : null}
                </div>
                <span className="text-third">{timeText}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 tabular-nums text-second">
                <span className="break-all">
                    {sizeText} {coinDisplayName}
                    {notionalText ? <span className="ml-1 text-third">({notionalText})</span> : null}
                </span>
                {taker ? (
                    <Link
                        href={RouteResolver.perpsProfile(taker)}
                        title={taker}
                        className="flex min-w-0 items-center gap-1 font-medium text-third hover:text-main hover:underline max-lg:-my-2.5 max-lg:py-2.5"
                    >
                        {takerRank !== undefined ? (
                            <Badge tone="highlight" size="sm" title={t`Hyperliquid PnL leaderboard`}>
                                #{takerRank}
                            </Badge>
                        ) : null}
                        {showTakerIdentity ? (
                            <PerpsTraderIdentity address={taker} avatarSize={16} />
                        ) : (
                            formatAddressEthereum(taker, 4)
                        )}
                    </Link>
                ) : null}
            </div>
        </div>
    );
});

const WhalesOnlyToggle = memo(function WhalesOnlyToggle({
    checked,
    onChange,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    const threshold = `$${formatPerpsCompactNumber(PERPS_WHALE_TRADE_USD)}`;
    return (
        <div className="flex items-center justify-between gap-2 text-xs leading-4">
            <span className="text-second">
                <Trans>Whales only ({threshold}+)</Trans>
            </span>
            <Switch size="sm" checked={checked} onChange={onChange} aria-label={t`Show whale trades only`} />
        </div>
    );
});

export const PerpsLiveTradesPanel = memo(function PerpsLiveTradesPanel({ coin, szDecimals, enabled, pageSize }: Props) {
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    const { trades, isLoading, error, retry } = usePerpsRecentTrades(coin, enabled);
    const ratio = useMemo(() => computePerpsTradesRatio(trades), [trades]);
    const [whalesOnly, setWhalesOnly] = useState(false);
    // The size at opening: a browser bar that slides away must not add rows under the finger.
    const [firstPage] = useState(pageSize);
    const [limit, setLimit] = useState(firstPage ?? Number.POSITIVE_INFINITY);
    const visibleTrades = useMemo(
        () => (whalesOnly ? trades.filter((trade) => getTradeNotional(trade) >= PERPS_WHALE_TRADE_USD) : trades),
        [trades, whalesOnly],
    );
    // Same query as the Leaderboard tab: one shared, CDN-cached fetch, never one per trade.
    const { data: leaderboard } = useQuery({
        queryKey: ['perps', 'leaderboard'],
        queryFn: fetchPerpsLeaderboard,
        staleTime: PERPS_LEADERBOARD_STALE_MS,
        enabled,
    });
    const rankIndex = useMemo(() => buildPerpsLeaderboardRankIndex(leaderboard), [leaderboard]);

    if (isLoading && !trades.length) {
        return (
            <div role="status" aria-label={t`Loading recent trades`} className="flex flex-col gap-2 p-3">
                {SKELETON_KEYS.slice(0, firstPage).map((key) => (
                    <div key={key} className="flex flex-col gap-1.5 border-b border-line pb-2">
                        <div className="flex justify-between gap-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-4 w-14" />
                        </div>
                        <div className="flex justify-between gap-2">
                            <Skeleton className="h-3.5 w-28" />
                            <Skeleton className="h-3.5 w-20" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (error && !trades.length) {
        return (
            <LoadErrorFallback size="sm" fill message={<Trans>Failed to load recent trades</Trans>} onRetry={retry} />
        );
    }

    if (!trades.length) {
        return <NoResultsFallback size="sm" fill message={<Trans>No recent trades</Trans>} />;
    }

    const buyVolumeText = ratio ? formatPerpsMarketUsd(ratio.buyVolume) : undefined;
    const sellVolumeText = ratio ? formatPerpsMarketUsd(ratio.sellVolume) : undefined;

    return (
        <div className="flex flex-col">
            {ratio ? (
                <div
                    aria-label={t`Buy and sell ratio`}
                    className="sticky top-0 z-10 flex flex-col gap-1.5 border-b border-line bg-primaryBottom px-3 py-2.5"
                >
                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums leading-4">
                        <span className="whitespace-nowrap font-semibold text-success" title={buyVolumeText?.exact}>
                            <Trans>Buy</Trans> {ratio.buyPercent}%
                        </span>
                        <span className="whitespace-nowrap font-semibold text-fail" title={sellVolumeText?.exact}>
                            {ratio.sellPercent}% <Trans>Sell</Trans>
                        </span>
                    </div>
                    <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-lightBg">
                        {ratio.buyPercent > 0 ? (
                            <div
                                className="h-full rounded-l-full bg-successSolid transition-[width] duration-300 ease-out"
                                style={{ width: `${ratio.buyPercent}%` }}
                            />
                        ) : null}
                        {ratio.sellPercent > 0 ? (
                            <div
                                className="h-full rounded-r-full bg-fail transition-[width] duration-300 ease-out"
                                style={{ width: `${ratio.sellPercent}%` }}
                            />
                        ) : null}
                    </div>
                    <WhalesOnlyToggle checked={whalesOnly} onChange={setWhalesOnly} />
                </div>
            ) : null}
            {visibleTrades.length ? (
                <div className="flex flex-col" role="list" aria-label={t`Recent trades`}>
                    {visibleTrades.slice(0, limit).map((trade) => {
                        const taker = trade.users?.[1];
                        return (
                            <TradeRow
                                key={`${trade.tid}-${trade.hash}`}
                                trade={trade}
                                coinDisplayName={coinDisplayName}
                                szDecimals={szDecimals}
                                takerRank={taker ? rankIndex.get(taker.toLowerCase()) : undefined}
                            />
                        );
                    })}
                    {firstPage && visibleTrades.length > limit ? (
                        <PerpsShowMoreButton onClick={() => setLimit((current) => current + 20)} />
                    ) : null}
                </div>
            ) : (
                <NoResultsFallback size="sm" message={<Trans>No whale trades in the recent tape</Trans>} />
            )}
        </div>
    );
});
