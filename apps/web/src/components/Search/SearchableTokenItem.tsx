'use client';

import { TokenPlatformType } from '@dimensiondev/enums';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import type { TokenWithMarket } from '@dimensiondev/workers-token';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type HTMLProps, memo } from 'react';

import { Link } from '#/components/Link.js';
import { bedStead } from '#/fonts/bedStead/index.js';
import { getSingleCoin } from '#/providers/firefly/endpoint/getSingleCoin.js';

interface SearchableTokenItemProps extends HTMLProps<HTMLAnchorElement> {
    token: TokenWithMarket;
    showChange?: boolean;
    showSymbol?: boolean;
    showRank?: boolean;
    showMarketInfo?: boolean;
    showMarketCap?: boolean;
    showSymbolInTitle?: boolean;
}

const MAX_TOP_TOKENS = 500;

export const SearchableTokenItem = memo(function SearchableTokenItem({
    token,
    className,
    showChange = true,
    showSymbol = true,
    showRank = true,
    showMarketInfo,
    showMarketCap,
    showSymbolInTitle = true,
    onClick,
}: SearchableTokenItemProps) {
    const currentPrice = token.market?.current_price;
    const priceChange = token.market?.price_change_percentage_24h;
    const marketCap = token.market?.market_cap;
    const hasCurrentPrice = typeof currentPrice === 'number' && Number.isFinite(currentPrice);
    const hasPriceChange = typeof priceChange === 'number' && Number.isFinite(priceChange);
    const hasMarketCap = showMarketCap && typeof marketCap === 'number' && Number.isFinite(marketCap) && marketCap > 0;
    const identityId = token.address || token.api_symbol || token.symbol;
    const isCex = token.platform_type
        ? token.platform_type === TokenPlatformType.Cex
        : !!token.id && !isValidAddress(token.id);

    const { data: tokenWithMarket } = useQuery({
        enabled: !!showMarketInfo,
        queryKey: isCex
            ? ['token', 'with-market-data', token.id]
            : ['token', 'with-market-data', token.chainId, token.address],
        queryFn: async () => {
            if (isCex) {
                return getSingleCoin({
                    coingecko_id: token.id,
                });
            } else if (token.chainId && token.address) {
                return getSingleCoin({
                    address: token.address,
                    chain_id: token.chainId,
                });
            }
            return null;
        },
    });

    if (!token.id && !identityId) return null;

    const tokenPageUrl = resolveTokenPageUrl(
        isValidAddress(token.id)
            ? { identity: token.id as string, chainId: token.chainId }
            : { identity: token.id || identityId, isCoinId: true, chainId: isCex ? undefined : token.chainId },
    );

    return (
        <Link
            className={classNames('flex items-center gap-3 p-3 hover:bg-bg', className)}
            href={tokenPageUrl}
            onClick={onClick}
        >
            <TokenIcon
                className="size-11 shrink-0 rounded-full"
                size={44}
                badgeSize={17}
                chainId={token.chainId}
                address={token.address}
                icon={token.largeLogo}
                disableBadge={isCex}
                name={token.name}
            />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-x-1 text-medium font-semibold text-secondary">
                    <span className="inline-block truncate leading-6 text-lightMain">{token.name}</span>
                    {showSymbol && showSymbolInTitle ? <span className="whitespace-nowrap">{token.symbol}</span> : null}
                    {showRank && token.market_cap_rank && token.market_cap_rank <= MAX_TOP_TOKENS ? (
                        <span className="whitespace-nowrap rounded bg-lightBg px-1 py-0.5 text-[10px]">
                            <Trans>Rank #{token.market_cap_rank}</Trans>
                        </span>
                    ) : null}
                </div>
                <div className="flex min-w-0 items-center gap-1 text-sm leading-5 text-second">
                    {showSymbol ? <span className="shrink-0">{token.symbol}</span> : null}
                    {token.address && !isCex ? (
                        <>
                            {showSymbol ? <span className="shrink-0 text-third">｜</span> : null}
                            <span
                                className={classNames('truncate text-third', bedStead.className)}
                                title={token.address}
                            >
                                {formatTokenAddress(token.address)}
                            </span>
                        </>
                    ) : null}
                    {hasMarketCap ? (
                        <>
                            {showSymbol || (token.address && !isCex) ? (
                                <span className="shrink-0 text-third">｜</span>
                            ) : null}
                            <span className="shrink-0">{formatMarketCap(marketCap, 1, '$')} MC</span>
                        </>
                    ) : null}
                    {showMarketInfo && tokenWithMarket ? (
                        <div className="flex gap-2">
                            <span className="text-sm leading-5 text-second">
                                {tokenWithMarket.market_data?.volume_usd_24h
                                    ? `$${nFormatter(tokenWithMarket.market_data.volume_usd_24h)}`
                                    : '-'}
                            </span>
                            <span className="text-sm leading-5 text-second">·</span>
                            <span className="text-sm leading-5 text-second">
                                {tokenWithMarket.market_data?.market_cap_usd
                                    ? `$${nFormatter(tokenWithMarket.market_data.market_cap_usd)}`
                                    : '-'}
                            </span>
                        </div>
                    ) : null}
                </div>
            </div>
            <div className="flex shrink-0 flex-col items-end justify-center">
                <div className="text-right font-inter text-base font-semibold leading-6 text-lightMain">
                    {hasCurrentPrice ? (
                        <>${renderShrankPrice(formatPrice(currentPrice, showMarketCap ? 6 : undefined) ?? '')}</>
                    ) : (
                        <span className="text-third">--</span>
                    )}
                </div>
                {showChange ? (
                    hasPriceChange ? (
                        <data
                            value={priceChange}
                            className={classNames('font-inter text-sm font-medium leading-5', {
                                'text-success': priceChange >= 0,
                                'text-danger': priceChange < 0,
                            })}
                        >
                            {priceChange === 0 ? null : priceChange > 0 ? '↑' : '↓'}
                            {Math.abs(priceChange).toFixed(2)}%
                        </data>
                    ) : (
                        <span className="font-inter text-sm font-medium leading-5 text-third">--</span>
                    )
                ) : null}
            </div>
        </Link>
    );
});
