'use client';

import DexScreenerIcon from '@dimensiondev/assets/dex-screener.svg';
import TwitterIcon from '@dimensiondev/assets/x-fill.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { SITE_URL } from '@dimensiondev/envs/web';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { PriceChartCard } from '@dimensiondev/ui/PriceChartCard';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { ETH_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { isZero } from '@dimensiondev/web3/numbers';
import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isZeroAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { t } from '@lingui/core/macro';
import { Plural, Trans } from '@lingui/react/macro';
import { first } from 'lodash-es';
import { type HTMLProps, memo, type ReactNode, useCallback, useMemo, useState } from 'react';
import urlcat from 'urlcat';
import { mainnet } from 'viem/chains';

import { Link } from '#/components/Link.js';
import { useWithinRangeRecords } from '#/components/PriceChart/useWithinRangeRecords.js';
import { TokenMoreAction } from '#/components/Token/TokenMoreAction.js';
import { TokenSecurityBar } from '#/components/TokenProfile/TokenSecurityBar.js';
import { TradeFilter } from '#/components/TokenProfile/TradeFilter.js';
import { useTradeInfo } from '#/components/TokenProfile/useTradeInfo.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveCoinGeckoChain } from '#/helpers/resolveCoinGeckoChain.js';
import { resolveCoinGeckoCoinChainId } from '#/helpers/resolveCoingeckoCoinChainId.js';
import { resolveDexScreenerUrl } from '#/helpers/resolveDexScreenerUrl.js';
import { resolveAddressLink } from '#/helpers/resolveExplorer.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useCoinPriceStats } from '#/hooks/useCoinPriceStats.js';
import { useCoinTrending } from '#/hooks/useCoinTrending.js';
import { usePriceTrendFlash } from '#/hooks/usePriceTrendFlash.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { useSingleCoin } from '#/hooks/useSingleCoin.js';
import { useTokenPrice } from '#/hooks/useTokenPrice.js';
import { useTokenSecurity } from '#/hooks/useTokenSecurity.js';
import { captureTokenDetailKlineClickEvent } from '#/providers/telemetry/captureTokenDetailEvent.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';
import type { Contract, Runtime } from '#/providers/types/Trending.js';
import { useDisplayCurrencyStore } from '#/store/useDisplayCurrencyStore.js';
import type { PriceRecord, TradeRecord } from '#/types/token.js';

const TRACING_RUNTIME_LIST: Runtime[] = [
    'ethereum',
    'base',
    'polygon-pos',
    'binance-smart-chain',
    'arbitrum-one',
    'optimistic-ethereum',
    'solana',
] as const;

function getRanges() {
    return [
        { id: '1h', label: <Trans>1H</Trans>, days: 1 },
        { id: '24h', label: <Trans>24H</Trans>, days: 1 },
        { id: '7d', label: <Trans>7D</Trans>, days: 7 },
        { id: '1m', label: <Trans>1M</Trans>, days: 30 },
        { id: '1y', label: <Trans>1Y</Trans>, days: 365 },
        { id: 'max', label: <Trans>Max</Trans>, days: undefined },
    ] as const;
}
function wrapLink(node: ReactNode, url: string, enabled: boolean) {
    if (!enabled) return node;
    return (
        <Link prefetch className="contents" href={url}>
            {node}
        </Link>
    );
}
/** Round to what formatPrice renders (2 decimals ≥ $1, else 4 significant digits). */
function toDisplayPrecision(price: number) {
    return price >= 1 ? Math.round(price * 100) / 100 : Number(price.toPrecision(4));
}

export interface TokenMarketDataProps extends HTMLProps<HTMLDivElement> {
    chainId?: number;
    address?: string;
    tradeRecords?: TradeRecord[];
    token: CoinGeckoToken;
    linkable?: boolean;
    rank?: number;
    range?: string | null;
    traderCount?: number;
    activeTradeHash?: string | null;
    onContractChange?: (contract: Contract) => void;
    onRangeChange?: (range: string) => void;
    onTradeSelect?: (tradeHash: string) => void;
}

export const TokenMarketData = memo(function TokenMarketData({
    chainId: propChainId,
    address: propAddress,
    linkable = false,
    token,
    rank,
    tradeRecords = EMPTY_LIST,
    range,
    traderCount,
    activeTradeHash: propTradeHash,
    onContractChange: _onContractChange,
    onRangeChange,
    onTradeSelect,
    ...rest
}: TokenMarketDataProps) {
    const ranges = getRanges();
    const { data: tokenPrice } = useTokenPrice(token.id);
    const { data: coin } = useSingleCoin(token.id, token.chainId, token.address);
    const { data: trending } = useCoinTrending(token.id);
    const runtimeAddress = propAddress || token.address;
    const coinChainId = token.id ? resolveCoinGeckoCoinChainId(token.id) : undefined;
    const contracts = useMemo(() => {
        if (trending?.contracts) {
            const contracts = trending.contracts.filter((x) => TRACING_RUNTIME_LIST.includes(x.runtime));
            if (coinChainId && contracts.length)
                return [
                    {
                        runtime: resolveCoinGeckoChain(coinChainId),
                        chainId: coinChainId,
                        address: ETH_NATIVE_TOKEN_ADDRESS,
                    } as Contract,
                    ...contracts,
                ];
            return contracts;
        }
        if (propChainId && !isZeroAddress(runtimeAddress))
            return [
                {
                    runtime: resolveCoinGeckoChain(propChainId),
                    chainId: propChainId,
                    address: runtimeAddress,
                } as Contract,
            ];
        return EMPTY_LIST;
    }, [coinChainId, propChainId, runtimeAddress, trending?.contracts]);
    const firstContract = first(contracts);
    const chainId = propChainId || token.chainId || firstContract?.chainId;
    const contract = (chainId ? contracts?.find((x) => x.chainId === chainId) : null) || firstContract;
    const address = contract?.address || runtimeAddress; // consistent with contractSelect
    const { data: security } = useTokenSecurity(chainId, address);
    const tradeInfo = useTradeInfo(token, chainId, address);
    const tradeChainId = chainId || tradeInfo.chainId;

    const [activeRecord, setActiveRecord] = useState<PriceRecord>();
    const [pendingTradeHash, setPendingTradeHash] = useState<string>();
    const [rangeId = range, setRangeId] = useState<string>();
    const currentRange = ranges.find((x) => x.id === rangeId) || ranges[1];

    const {
        data: priceStats = EMPTY_LIST,
        isPending,
        isError,
    } = useCoinPriceStats(token.id, tradeChainId, address, currentRange.days);
    const stats = useMemo(
        () => (currentRange.id === '1h' ? priceStats.slice(-12) : priceStats),
        [currentRange.id, priceStats],
    );
    const [tradeDirection, setTradeDirection] = useState<TradeRecord['type']>();
    const withinRangeTradeRecords = useWithinRangeRecords(
        stats,
        tradeRecords,
        tradeDirection,
        currentRange.id === 'max',
    );
    const [activeTradeHash = propTradeHash, setActiveTradeHash] = useState<string>();

    const invalidData = useMemo(() => stats.length === 0 || stats.every((item) => isZero(item.value)), [stats]);
    const change24h = coin?.market_data?.price_change_percentage_24h ?? token.changePercent24h;

    const baseInfo = (
        <>
            <TextOverflowTooltip content={token.name} placement="top">
                <strong className="ml-0.5 min-w-0 truncate text-medium font-bold text-main">{token.name}</strong>
            </TextOverflowTooltip>
            <span className="whitespace-nowrap font-inter text-medium font-bold uppercase">{token.symbol}</span>
        </>
    );

    const handleDotClick = useCallback(
        (tradeHash: string) => {
            setActiveTradeHash(tradeHash);
            onTradeSelect?.(tradeHash);
        },
        [onTradeSelect],
    );

    const tokenRank = rank ?? token.rank;
    // Watch the polled price only (not the fallback) so refresh ticks alone flash;
    // undefined during chart hover aborts the flash.
    const flashPrice = activeRecord || tokenPrice === undefined ? undefined : toDisplayPrecision(tokenPrice);
    const priceTrend = usePriceTrendFlash(flashPrice, { resetKey: token.id });
    const price = tokenPrice ?? coin?.market_data?.token_price_usd ?? token.price;
    // `token_price_usd` arrives as a string from /v2/token/single_token.
    const usdPrice = price === undefined ? undefined : Number(price);
    const displayCurrency = useDisplayCurrencyStore.use.currency();

    const tokenPageUrl = resolveTokenPageUrl({
        identity: token.id || address || token.symbol,
        chainId,
        address,
        isCoinId: !!token.id,
    });
    const tokenShareLongUrl = useShareUrl(urlcat(SITE_URL, tokenPageUrl));
    const { register: registerTokenShareLink } = useShortShareUrl(tokenShareLongUrl);

    const twitter_url = trending?.coin.twitter_url;
    const socialLinks = useMemo(() => {
        if (!chainId || !address) return EMPTY_LIST;
        return [
            {
                name: 'explorer',
                url: chainId ? resolveAddressLink(chainId, address) : null,
                icon: GlobeIcon,
            },
            {
                name: 'dex-screener',
                url: chainId ? resolveDexScreenerUrl(chainId, address) : null,
                icon: DexScreenerIcon,
            },
            {
                label: 'twitter',
                url: twitter_url,
                icon: TwitterIcon,
            },
        ].filter((x) => x.url);
    }, [address, chainId, twitter_url]);

    const contractSelect =
        chainId && address ? (
            <div
                className="mt-0.5 inline-flex h-[30px] w-auto cursor-pointer items-center gap-1 rounded-full border border-lightLineSecond bg-bg02 px-2 text-sm text-main"
                data-address={address}
            >
                <div className="inline-flex items-center gap-1">
                    <ChainIcon size={14} chainId={chainId} />
                    {address ? formatAddress(address, 4) : null}
                </div>
                <CopyTextButton
                    text={address}
                    className="text-main"
                    onClick={stopPropagation}
                    onCopied={() => enqueueSuccessMessage(t`Copied`)}
                />
                {contracts.length > 1 ? <ChevronDownIcon width={14} height={14} className="text-second" /> : null}
            </div>
        ) : null;

    const icon = (
        <TokenIcon
            icon={token.logoURL}
            alt={token.name}
            name={token.name}
            size={36}
            chainId={chainId}
            disableBadge={!!contractSelect}
            coingeckoChain={contract?.runtime}
            className="shrink-0"
        />
    );

    return (
        <PriceChartCard
            {...rest}
            bordered={false}
            className={cn('gap-1.5 p-3', rest.className)}
            ticker={token.symbol}
            title={token.name}
            records={stats}
            pending={isPending}
            empty={invalidData}
            error={isError}
            price={formatPrice(price) ?? '-'}
            usd={usdPrice}
            currency={displayCurrency === 'auto' ? undefined : displayCurrency}
            changePercent={typeof change24h === 'number' ? change24h : undefined}
            priceTrend={priceTrend}
            range={currentRange.id}
            ranges={ranges}
            onRangeChange={(next) => {
                setRangeId(next);
                onRangeChange?.(next);
            }}
            onHover={setActiveRecord}
            header={
                <div className="flex min-h-[42px] min-w-0 items-center gap-3">
                    {wrapLink(icon, tokenPageUrl, linkable)}
                    <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex min-w-0 flex-col items-start gap-1 leading-6 text-second md:flex-row md:items-center">
                            <div className="flex w-full items-center gap-1 truncate md:w-auto">
                                {wrapLink(baseInfo, tokenPageUrl, linkable)}
                            </div>
                            <div className="flex items-center gap-1">
                                {tokenRank ? (
                                    <Badge tone="highlight" variant="solid" size="sm">
                                        <Trans>Rank #{tokenRank}</Trans>
                                    </Badge>
                                ) : null}
                                <div className="ml-1 flex items-center gap-1">
                                    {socialLinks.map((link) => (
                                        <Link
                                            key={link.name}
                                            href={link.url!}
                                            target="_blank"
                                            className="inline-flex size-6 items-center justify-center rounded-lg bg-input dark:bg-bg"
                                        >
                                            <link.icon width={16} height={16} />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                        {traderCount ? (
                            <div className="text-sm leading-[14px] text-second">
                                <Plural
                                    value={traderCount}
                                    one="Traded by # person you follow"
                                    other="Traded by # people you follow"
                                />
                            </div>
                        ) : null}
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-2 empty:hidden">
                        <TokenMoreAction
                            token={token}
                            chainId={chainId || mainnet.id}
                            address={address}
                            link={tokenShareLongUrl}
                            register={registerTokenShareLink}
                        />
                    </div>
                </div>
            }
            beforeChart={<TokenSecurityBar security={security || undefined} />}
            tradeRecords={withinRangeTradeRecords}
            activeTradeHash={pendingTradeHash ?? activeTradeHash ?? propTradeHash}
            onDotClick={handleDotClick}
            onPointClick={captureTokenDetailKlineClickEvent}
            afterChart={
                <div className="flex h-[10px] items-center">
                    {withinRangeTradeRecords.length > 1 ? (
                        <div className="no-scrollbar flex grow flex-nowrap gap-1 overflow-auto">
                            {withinRangeTradeRecords.map((trade, i) => {
                                const activeRecordIndex = activeRecord
                                    ? withinRangeTradeRecords.findIndex((x) => x.date === activeRecord?.date)
                                    : undefined;
                                return (
                                    <div
                                        key={i}
                                        className="group min-w-4 max-w-[60px] shrink-0 grow cursor-pointer py-1 first:ml-auto last:mr-auto"
                                        onClick={() => {
                                            setActiveTradeHash((hash) =>
                                                trade.hash === hash ? undefined : trade.hash,
                                            );
                                        }}
                                        onMouseEnter={() => {
                                            setPendingTradeHash(trade.hash);
                                        }}
                                        onMouseLeave={() => {
                                            setPendingTradeHash(undefined);
                                        }}
                                    >
                                        <div
                                            className={cn(
                                                'h-[2px] grow cursor-pointer rounded-[2px] group-hover:bg-third group-hover:dark:bg-secondary',
                                                activeTradeHash === trade.hash || activeRecordIndex === i
                                                    ? 'bg-third dark:bg-secondary'
                                                    : 'bg-secondaryLine',
                                            )}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    ) : null}
                </div>
            }
            rangeTrailing={<TradeFilter value={tradeDirection} onChange={setTradeDirection} />}
        />
    );
});
