'use client';

import { Indicator, type IndicatorProps } from '@dimensiondev/ui/Indicator';
import { TokenEmbedCard } from '@dimensiondev/ui/post-links/TokenEmbedCard';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { memo, useLayoutEffect } from 'react';

import { SecurityBadge } from '#/components/EmbedCards/TokenSecurityBadge.js';
import type { AddressCardProps } from '#/components/EmbedCards/types.js';
import { Link } from '#/components/Link.js';
import { SwapButton } from '#/components/TokenProfile/SwapButton.js';
import { useTradeInfo } from '#/components/TokenProfile/useTradeInfo.js';
import { dynamic } from '#/esm/dynamic.js';
import { useCoinPrice24hStats } from '#/hooks/useCoinPriceStats.js';
import { useCoinTrending } from '#/hooks/useCoinTrending.js';
import { useDetectToken } from '#/hooks/useDetectToken.js';
import { useSingleCoin } from '#/hooks/useSingleCoin.js';
import { useTokenInfo } from '#/hooks/useTokenInfo.js';
import { useTokenSecurity } from '#/hooks/useTokenSecurity.js';

// Lazy-load the recharts-backed chart so the (large) recharts bundle is split out of the
// feed's initial JS and only fetched when a token embed actually mounts.
const SimplePriceChart = dynamic(
    () => import('#/components/PriceChart/SimplePriceChart.js').then((m) => m.SimplePriceChart),
    { ssr: false },
);

interface TokenCardProps extends AddressCardProps {
    /** The chain of a `chain:address` smart tag — resolves the token by address+chain instead of backend detection. */
    chainId?: number;
    /**
     * CoinGecko id of a native coin (ETH, BTC, SOL), which has no contract
     * address to detect; `address` is ignored. Resolved like the token page's
     * coin-id route; the swap side comes from `useTradeInfo`.
     */
    coingeckoId?: string;
}

export const TokenCard = memo<TokenCardProps>(function TokenCard({
    address,
    chainId: taggedChainId,
    coingeckoId: nativeCoinId,
    domain: _domain,
    ...rest
}) {
    const { data: detected } = useDetectToken(address, !nativeCoinId && taggedChainId === undefined);
    const attributes = detected?.contract_info?.attributes;
    const coingecko_coin_id = attributes?.coingecko_coin_id;

    const { data: token } = useTokenInfo(
        nativeCoinId
            ? { coingecko_id: nativeCoinId }
            : taggedChainId === undefined
              ? { coingecko_id: coingecko_coin_id, address }
              : { address, chain_id: taggedChainId },
    );
    const { data: trending } = useCoinTrending(token?.id);
    const tradeInfo = useTradeInfo(token, taggedChainId, nativeCoinId ? undefined : address);

    const market = trending?.market;

    const chainId = detected?.chain_id ? +detected.chain_id : (taggedChainId ?? tradeInfo.chainId);
    const { data: coin } = useSingleCoin(token?.id, chainId, address);
    const { priceStats, isPending, isUp } = useCoinPrice24hStats(coingecko_coin_id || token?.id, chainId, address);

    const { data: tokenSecurity } = useTokenSecurity(chainId, nativeCoinId ? undefined : address);

    if (!token) return null;
    const price = attributes?.price_usd ?? coin?.market_data?.token_price_usd;
    const market_cap = attributes?.market_cap_usd ?? coin?.market_data?.market_cap_usd;
    const tokenPageUrl = nativeCoinId
        ? resolveTokenPageUrl({ identity: nativeCoinId, isCoinId: true })
        : resolveTokenPageUrl({ identity: token.symbol, address, chainId });

    const rank = token.rank || coin?.market_cap_rank || trending?.coin.market_cap_rank;

    return (
        <TokenEmbedCard
            {...rest}
            symbol={token.symbol}
            tokenPageUrl={tokenPageUrl}
            address={nativeCoinId ? '' : address}
            addressLabel={nativeCoinId ? null : formatAddress(address, 4)}
            marketCap={market_cap ? `$${formatMarketCap(market_cap)}` : undefined}
            rank={rank}
            changePercent={
                market?.price_change_percentage_24h_in_currency ??
                coin?.market_data?.price_change_percentage_24h ??
                null
            }
            price={renderShrankPrice(formatPrice(price) ?? '-')}
            isUp={isUp}
            isChartLoading={isPending}
            icon={
                <TokenIcon
                    icon={token.logoURL}
                    chainId={chainId}
                    alt={token.name}
                    name={token.name}
                    width={30}
                    height={30}
                />
            }
            securityBadge={tokenSecurity ? <SecurityBadge security={tokenSecurity} /> : undefined}
            swapButton={
                nativeCoinId && tradeInfo.tradable ? (
                    <SwapButton
                        className="inline-flex h-8 items-center gap-1 px-3 py-0"
                        swapProps={{ chainId: tradeInfo.chainId, toToken: tradeInfo.address }}
                    />
                ) : attributes?.address && tradeInfo.tradable && detected?.type === 'eth' ? (
                    <SwapButton
                        className="inline-flex h-8 items-center gap-1 px-3 py-0"
                        swapProps={
                            detected?.chain_id
                                ? { chainId: +detected.chain_id, toToken: attributes.address }
                                : undefined
                        }
                    />
                ) : undefined
            }
            chart={<SimplePriceChart records={priceStats} className="size-full" />}
            LinkComponent={Link}
        />
    );
});

interface TokenCardIndicatorProps extends IndicatorProps, Pick<TokenCardProps, 'address' | 'chainId'> {
    data: string;
    onAvailableUpdate: (data: string, available: boolean) => void;
}

export const TokenCardIndicator = memo<TokenCardIndicatorProps>(function TokenCardIndicator({
    address,
    chainId,
    data,
    onAvailableUpdate,
    ...rest
}) {
    const { data: token } = useTokenInfo({ address, chain_id: chainId });

    useLayoutEffect(() => {
        onAvailableUpdate(data, !!token);
    }, [data, token, onAvailableUpdate]);

    if (!token) return null;
    return <Indicator {...rest} />;
});
