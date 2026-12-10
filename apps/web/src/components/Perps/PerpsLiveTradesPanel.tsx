'use client';

import { formatPerpsPrice, formatPerpsSize } from '@dimensiondev/perps-core/utils';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import dayjs from 'dayjs';
import { memo, useMemo } from 'react';

import { type PerpsRecentTrade, usePerpsRecentTrades } from '#/components/Perps/hooks/usePerpsRecentTrades.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { Link } from '#/esm/Link.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface Props {
    coin: string;
    szDecimals?: number;
    enabled: boolean;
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

const SKELETON_KEYS = ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr5', 'tr6', 'tr7'] as const;

const TradeRow = memo(function TradeRow({
    trade,
    coinDisplayName,
    szDecimals,
}: {
    trade: PerpsRecentTrade;
    coinDisplayName: string;
    szDecimals?: number;
}) {
    const isBuy = trade.side === 'B';
    const priceText = szDecimals === undefined ? trade.px : formatPerpsPrice(trade.px, szDecimals);
    const sizeText = szDecimals === undefined ? trade.sz : formatPerpsSize(trade.sz, szDecimals);
    const notional = new BigNumber(trade.px).multipliedBy(trade.sz);
    const notionalText = notional.isFinite() ? formatPerpsMarketUsd(notional).display : undefined;
    const taker = trade.users?.[1];
    const timeText = dayjs(trade.time).format('HH:mm:ss');

    return (
        <div className="flex flex-col gap-0.5 px-3 py-1.5 text-xs leading-4">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 tabular-nums">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cn('font-semibold', isBuy ? 'text-success' : 'text-fail')}>
                        {isBuy ? <Trans>Buy</Trans> : <Trans>Sell</Trans>}
                    </span>
                    <span className="font-semibold text-main">${priceText}</span>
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
                        className="font-medium text-third hover:text-main hover:underline"
                    >
                        {formatAddressEthereum(taker, 4)}
                    </Link>
                ) : null}
            </div>
        </div>
    );
});

export const PerpsLiveTradesPanel = memo(function PerpsLiveTradesPanel({ coin, szDecimals, enabled }: Props) {
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    const { trades, isLoading, error, retry } = usePerpsRecentTrades(coin, enabled);
    const ratio = useMemo(() => computePerpsTradesRatio(trades), [trades]);

    if (isLoading && !trades.length) {
        return (
            <div role="status" aria-label={t`Loading recent trades`} className="flex flex-col gap-2 p-3">
                {SKELETON_KEYS.map((key) => (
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
                </div>
            ) : null}
            <div className="flex flex-col" role="list" aria-label={t`Recent trades`}>
                {trades.map((trade) => (
                    <TradeRow
                        key={`${trade.tid}-${trade.hash}`}
                        trade={trade}
                        coinDisplayName={coinDisplayName}
                        szDecimals={szDecimals}
                    />
                ))}
            </div>
        </div>
    );
});
