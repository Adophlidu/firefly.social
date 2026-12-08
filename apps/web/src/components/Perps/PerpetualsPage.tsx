'use client';

import { useRouter } from '@bprogress/next';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import {
    encodePerpsIntent,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsIntent,
    type PerpsModifyOrderIntent,
    type PerpsOrderOutcome,
    type PerpsPageMarketChanged,
    toPerpsWalletPath,
} from '@dimensiondev/iframe-bridge';
import { formatPerpsFunding, formatPerpsPercent, formatPerpsPrice } from '@dimensiondev/perps-core/utils';
import { type PerpsAddress, usePerpsClient } from '@dimensiondev/perps-react';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { useSearchParams } from 'next/navigation.js';
import { useQueryState } from 'nuqs';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { toPerpsMarketDisplayName, toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { createPerpsOrderBookIntent } from '#/components/Perps/orderBookIntent.js';
import { PerpsAccountHeader } from '#/components/Perps/PerpsAccountHeader.js';
import { PerpsAccountPanels } from '#/components/Perps/PerpsAccountPanels.js';
import {
    PERPS_TAKES_TAB,
    type PerpsAccountTab,
    perpsAccountTabParser,
    resolvePerpsMarketPath,
} from '#/components/Perps/perpsAccountTab.js';
import { PerpsChart } from '#/components/Perps/PerpsChart.js';
import { PerpsHotMarkets } from '#/components/Perps/PerpsHotMarkets.js';
import { fetchPerpsHotMarkets, PERPS_HOT_MARKETS_REFRESH_MS } from '#/components/Perps/perpsHotMarketsQuery.js';
import { PerpsMarketSelector } from '#/components/Perps/PerpsMarketSelector.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsOrderBook } from '#/components/Perps/PerpsOrderBook.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { PerpsRollingNumber } from '#/components/Perps/PerpsRollingNumber.js';
import { perpsTradeParser } from '#/components/Perps/perpsTradeParam.js';
import { usePerpsAccountSubscriptions } from '#/components/Perps/usePerpsAccountSubscriptions.js';
import { usePerpsMarketData } from '#/components/Perps/usePerpsMarketData.js';
import { usePerpsMutationSubscriber } from '#/components/Perps/usePerpsMutationSubscriber.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import { perpsToChatClientTool } from '#/helpers/toChatClientTool.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useMobileBottomBarInset } from '#/hooks/useMobileBottomBarInset.js';
import { useOpenFireflyWalletWhenReady } from '#/hooks/useOpenFireflyWalletWhenReady.js';
import { usePrivyAddresses } from '#/hooks/usePrivyAddresses.js';
import {
    capturePerpsEvent,
    formatPerpsTelemetryToken,
    parsePerpsMarketSource,
    resolvePerpsActionClickEvent,
} from '#/providers/telemetry/capturePerpsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

type WorkspaceTab = 'chart' | 'order-book' | 'details';

interface Props {
    coin: string;
}

function formatFundingCountdown(now: number) {
    const hour = 60 * 60 * 1000;
    const remainingSeconds = Math.ceil((hour - (now % hour)) / 1000);
    const hours = Math.floor(remainingSeconds / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = remainingSeconds % 60;
    return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':');
}

const PerpsFundingMetric = memo(function PerpsFundingMetric({
    funding,
    isLoading,
}: {
    funding?: string;
    isLoading: boolean;
}) {
    const [countdown, setCountdown] = useState('--:--:--');

    useEffect(() => {
        const updateCountdown = () => setCountdown(formatFundingCountdown(Date.now()));
        updateCountdown();
        let timer: ReturnType<typeof setInterval> | null = setInterval(updateCountdown, 1_000);

        const handleVisibilityChange = () => {
            if (document.hidden) {
                if (timer !== null) {
                    clearInterval(timer);
                    timer = null;
                }
            } else {
                if (timer === null) {
                    updateCountdown();
                    timer = setInterval(updateCountdown, 1_000);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (timer !== null) clearInterval(timer);
        };
    }, []);

    const rate = new BigNumber(funding ?? '');
    const hasRate = rate.isFinite();
    const rateText = formatPerpsFunding(funding);

    return (
        <PerpsMetric
            label={<Trans>Funding/Countdown</Trans>}
            value={
                <>
                    {isLoading ? (
                        <Skeleton className="h-5 w-12" />
                    ) : (
                        <span className={hasRate ? (rate.gte(0) ? 'text-success' : 'text-fail') : undefined}>
                            <PerpsRollingNumber value={rateText} numericValue={funding} />
                        </span>
                    )}
                    <span>{countdown}</span>
                </>
            }
            valueClassName="flex items-center gap-1"
            helpLabel={t`About Funding`}
            description={<Trans>The current hourly funding rate paid between long and short positions.</Trans>}
        />
    );
});

interface PerpsMarketDetailsProps {
    mark: string;
    oracle: string;
    volume: ReturnType<typeof formatPerpsMarketUsd>;
    interest: ReturnType<typeof formatPerpsMarketUsd>;
    funding?: string;
    description?: string;
    isDescriptionLoading: boolean;
}

const PerpsMarketDetails = memo(function PerpsMarketDetails({
    mark,
    oracle,
    volume,
    interest,
    funding,
    description,
    isDescriptionLoading,
}: PerpsMarketDetailsProps) {
    const [countdown, setCountdown] = useState('--:--:--');

    useEffect(() => {
        const updateCountdown = () => setCountdown(formatFundingCountdown(Date.now()));
        updateCountdown();
        let timer: ReturnType<typeof setInterval> | null = setInterval(updateCountdown, 1_000);

        const handleVisibilityChange = () => {
            if (document.hidden) {
                if (timer !== null) {
                    clearInterval(timer);
                    timer = null;
                }
            } else {
                if (timer === null) {
                    updateCountdown();
                    timer = setInterval(updateCountdown, 1_000);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (timer !== null) clearInterval(timer);
        };
    }, []);

    const rate = new BigNumber(funding ?? '');
    const hasRate = rate.isFinite();
    const metrics = [
        { key: 'mark', label: <Trans>Mark Price</Trans>, value: mark },
        { key: 'oracle', label: <Trans>Oracle Price</Trans>, value: oracle },
        { key: 'volume', label: <Trans>24h Volume</Trans>, value: volume.display, title: volume.exact },
        { key: 'interest', label: <Trans>Open Interest</Trans>, value: interest.display, title: interest.exact },
        {
            key: 'funding',
            label: <Trans>Funding Rate</Trans>,
            value: formatPerpsFunding(funding),
            valueClassName: hasRate ? (rate.gte(0) ? 'text-success' : 'text-fail') : undefined,
        },
        { key: 'countdown', label: <Trans>Settlement Countdown</Trans>, value: countdown },
    ];

    return (
        <div className={styles.marketDetails}>
            <dl className={styles.marketDetailsGrid}>
                {metrics.map((metric) => (
                    <div key={metric.key} className={styles.marketDetailsMetric}>
                        <dt>{metric.label}</dt>
                        <dd className={metric.valueClassName} title={metric.title}>
                            {metric.value}
                        </dd>
                    </div>
                ))}
            </dl>
            {isDescriptionLoading ? (
                <div className={styles.marketDescriptionLoading} aria-label={t`Loading contract overview`}>
                    <span />
                    <span />
                    <span />
                </div>
            ) : description ? (
                <section className={styles.marketDescription}>
                    <h2>
                        <Trans>Contract Overview</Trans>
                    </h2>
                    <p dir="auto">{description}</p>
                    <div className={styles.marketDescriptionSource}>
                        <Trans>Data source</Trans>
                        <a href="https://hyperliquid.xyz" target="_blank" rel="noopener noreferrer">
                            Hyperliquid
                        </a>
                    </div>
                </section>
            ) : null}
        </div>
    );
});

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function PerpetualsPage({ coin: selectedCoin }: Props) {
    const client = usePerpsClient();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { updateSidebarOpen } = useNavigatorState();
    const openFireflyWalletWhenReady = useOpenFireflyWalletWhenReady();
    const selectedMarketDisplayName = toPerpsMarketDisplayName(selectedCoin);
    const { coinInfo, isLoading: isMarketsLoading, markets, rawCoin, error } = usePerpsMarketData(selectedCoin);
    const { evm: privyEvmAddress } = usePrivyAddresses();
    const accountAddress = privyEvmAddress as PerpsAddress | undefined;
    const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('chart');
    const [accountTab, setAccountTab] = useQueryState('accountTab', perpsAccountTabParser);
    const [tradeSide, setTradeSide] = useQueryState('trade', perpsTradeParser);
    const isLogin = useIsLoginFirefly();
    const [selectedFavorite, setSelectedFavorite] = useState(false);
    const tradeBarRef = useRef<HTMLDivElement>(null);
    useMobileBottomBarInset(tradeBarRef);
    const telemetryMaxLeverage = coinInfo?.maxLeverage;
    const telemetryToken = formatPerpsTelemetryToken(selectedCoin, telemetryMaxLeverage);
    const telemetrySource = parsePerpsMarketSource(searchParams.get('source'));
    const annotationQuery = useQuery({
        queryKey: ['hyperliquid', 'perp-annotation', rawCoin],
        queryFn: ({ signal }) => client.info.perpAnnotation({ coin: rawCoin }, signal),
        staleTime: Number.POSITIVE_INFINITY,
    });
    const hotMarketsQuery = useQuery({
        queryKey: ['perps', 'hot-markets'],
        queryFn: fetchPerpsHotMarkets,
        staleTime: PERPS_HOT_MARKETS_REFRESH_MS,
        refetchInterval: PERPS_HOT_MARKETS_REFRESH_MS,
    });
    const hotCoins = useMemo(
        () => new Set(hotMarketsQuery.data?.map(({ coin }) => coin.toLowerCase())),
        [hotMarketsQuery.data],
    );
    const markPriceByCoin = useMemo(
        () =>
            new Map(
                markets.flatMap((market) =>
                    'lastPrice' in market && market.lastPrice
                        ? [[toRawPerpsMarketName(market.coin), market.lastPrice] as const]
                        : [],
                ),
            ),
        [markets],
    );
    usePerpsAccountSubscriptions(accountAddress);
    const handleAccountTabChange = useCallback(
        (tab: PerpsAccountTab) => {
            void setAccountTab(tab);
        },
        [setAccountTab],
    );
    const handleOrderOutcome = useCallback(
        (outcome: PerpsOrderOutcome) => {
            handleAccountTabChange(outcome === 'filled' ? 'positions' : 'orders');
        },
        [handleAccountTabChange],
    );
    usePerpsMutationSubscriber(accountAddress, handleOrderOutcome);

    useEffect(() => {
        if (telemetryMaxLeverage === undefined) return;
        capturePerpsEvent(EventId.PERPS_MARKET_OPEN_SUCCESS, {
            token: telemetryToken,
            source: telemetrySource,
        });
    }, [telemetryMaxLeverage, telemetrySource, telemetryToken]);

    useEffect(() => {
        if (!accountAddress) return;
        // Comments and Top Traders have no per-tab analytics; only the trading tabs report.
        if (accountTab === PERPS_TAKES_TAB || accountTab === 'traders') return;
        const eventId =
            accountTab === 'positions'
                ? EventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS
                : accountTab === 'orders'
                  ? EventId.PERPS_ORDERS_LIST_OPEN_SUCCESS
                  : EventId.PERPS_TRADING_HISTORY_OPEN_SUCCESS;
        capturePerpsEvent(eventId, { firefly_wallet_address: accountAddress });
    }, [accountAddress, accountTab]);

    const handleSelectMarket = useCallback(
        (coin: string) => {
            const nextSearchParams = new URLSearchParams(searchParams);
            nextSearchParams.set('source', 'perps detail');
            router.replace(resolvePerpsMarketPath(coin, accountTab, nextSearchParams));
        },
        [accountTab, router, searchParams],
    );

    const handleWalletIntent = useCallback(
        async (intent: PerpsIntent) => {
            if (!useFireflyProfileStore.getState().currentProfileSession) {
                openLoginModal();
                return;
            }
            if (accountAddress) {
                switch (intent.kind) {
                    case 'add-margin':
                    case 'edit-tpsl':
                    case 'market-close':
                    case 'limit-close':
                    case 'cancel-order':
                    case 'cancel-all':
                    case 'close-all':
                        capturePerpsEvent(resolvePerpsActionClickEvent(intent), {
                            firefly_wallet_address: accountAddress,
                        });
                }
            }
            // The drawer opens at once; the wallet lands on the intent when its handshake is done.
            const opened = await openFireflyWalletWhenReady(
                toPerpsWalletPath(intent, {
                    openId: crypto.randomUUID(),
                    accountOpenTracked: intent.kind === 'account',
                }),
            );
            if (!opened) return;
            if (intent.kind === 'account') {
                capturePerpsEvent(EventId.PERPS_ACCOUNT_OPEN_SUCCESS, {});
            } else if (accountAddress && intent.kind === 'deposit') {
                capturePerpsEvent(EventId.PERPS_ADD_FUNDS_OPEN_SUCCESS, {
                    firefly_wallet_address: accountAddress,
                });
            } else if (accountAddress && intent.kind === 'withdraw') {
                capturePerpsEvent(EventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS, {
                    firefly_wallet_address: accountAddress,
                });
            }
        },
        [accountAddress, openFireflyWalletWhenReady],
    );
    const handleModifyOrder = useCallback(async (intent: PerpsModifyOrderIntent) => {
        if (!useFireflyProfileStore.getState().currentProfileSession) {
            openLoginModal();
            throw new Error(t`Sign in to modify this order`);
        }
        if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
        await iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_EXECUTE_PERPS_MODIFY_ORDER,
            { encodedIntent: encodePerpsIntent(intent) },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        );
    }, []);

    const change = coinInfo?.priceDiffRatio;
    // Skeletons replace the '--' placeholders while the first price is still on its way (#11611).
    const isMarketLoading = !coinInfo;
    const markPrice = new BigNumber(coinInfo?.assetCtx?.markPx ?? '');
    const previousPrice = new BigNumber(coinInfo?.assetCtx?.prevDayPx ?? '');
    const changeAmount = markPrice.isFinite() && previousPrice.isFinite() ? markPrice.minus(previousPrice) : undefined;
    const metricValues = useMemo(() => {
        const szDecimals = coinInfo?.szDecimals;
        const formattedChangeAmount =
            changeAmount && szDecimals !== undefined
                ? `${changeAmount.gte(0) ? '+' : '-'}${formatPerpsPrice(changeAmount.abs(), szDecimals)}/`
                : '';
        const openInterest =
            coinInfo?.assetCtx?.openInterest && coinInfo.assetCtx.markPx
                ? new BigNumber(coinInfo.assetCtx.openInterest).multipliedBy(coinInfo.assetCtx.markPx)
                : undefined;
        const volume = formatPerpsMarketUsd(coinInfo?.assetCtx?.dayNtlVlm);
        const interest = formatPerpsMarketUsd(openInterest);
        return {
            leverage: coinInfo ? `${coinInfo.maxLeverage}x` : '--',
            mark: szDecimals === undefined ? '--' : formatPerpsPrice(coinInfo?.assetCtx?.markPx, szDecimals),
            markNumeric: coinInfo?.assetCtx?.markPx,
            oracle: szDecimals === undefined ? '--' : formatPerpsPrice(coinInfo?.assetCtx?.oraclePx, szDecimals),
            oracleNumeric: coinInfo?.assetCtx?.oraclePx,
            change:
                change === undefined ? '--' : `${formattedChangeAmount}${formatPerpsPercent(change, { signed: true })}`,
            changeNumeric: change,
            volume,
            volumeNumeric: coinInfo?.assetCtx?.dayNtlVlm,
            interest,
            interestNumeric: openInterest?.toFixed(),
        };
    }, [change, changeAmount, coinInfo]);

    const buyIntent = useCallback(
        () =>
            void handleWalletIntent({
                kind: 'place-order',
                coin: selectedCoin,
                direction: 'buy',
                orderType: 'market',
                favorite: selectedFavorite,
            }),
        [handleWalletIntent, selectedCoin, selectedFavorite],
    );
    const sellIntent = useCallback(
        () =>
            void handleWalletIntent({
                kind: 'place-order',
                coin: selectedCoin,
                direction: 'sell',
                orderType: 'market',
                favorite: selectedFavorite,
            }),
        [handleWalletIntent, selectedCoin, selectedFavorite],
    );

    // Tell the wallet which market this page shows, on arrival and on every switch. An order form
    // left open on another market follows; any other wallet page ignores it. Sent only once the
    // wallet can receive it: before that there is no open form to correct.
    const isWalletAuthorized = useFireflyWalletStore((state) => state.isAuthorized);
    useEffect(() => {
        if (!isWalletAuthorized) return;
        const data = {
            type: 'PERPS_PAGE_MARKET_CHANGED',
            coin: selectedCoin,
            favorite: selectedFavorite,
        } satisfies PerpsPageMarketChanged;
        iframeBridgeProvider
            .request(
                IframeBridgeMethod.FIREFLY_WALLET_NOTIFY,
                { type: data.type, data },
                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
            )
            // A wallet deployed before this message existed rejects it; nothing here depends on the answer.
            .catch(() => {});
    }, [isWalletAuthorized, selectedCoin, selectedFavorite]);

    // A shared ?trade=long|short link opens the order form on that side. A signed-out visitor
    // sees the market first; the form opens once they have signed in. The param is consumed
    // once, so a reload or a market switch does not reopen the form.
    const consumedTradeSideRef = useRef(false);
    useEffect(() => {
        if (!tradeSide || !isLogin || consumedTradeSideRef.current) return;
        consumedTradeSideRef.current = true;
        void setTradeSide(null);
        if (tradeSide === 'long') buyIntent();
        else sellIntent();
    }, [buyIntent, isLogin, sellIntent, setTradeSide, tradeSide]);
    // Next hides this page instead of unmounting it, so the next visit's link needs a fresh guard. Not
    // reset when the param clears: it flips back for a moment while the URL updates.
    useEffect(
        () => () => {
            consumedTradeSideRef.current = false;
        },
        [],
    );
    const handleOrderBookPriceSelect = useCallback(
        (limitPrice: string, side: 'ask' | 'bid') =>
            void handleWalletIntent(
                createPerpsOrderBookIntent({
                    coin: selectedCoin,
                    limitPrice,
                    side,
                    favorite: selectedFavorite,
                }),
            ),
        [handleWalletIntent, selectedCoin, selectedFavorite],
    );

    return (
        <div className={styles.shell}>
            <div className={cn(styles.page, 'min-h-screen w-full overflow-x-hidden bg-primaryBottom text-main')}>
                <header className={cn(styles.pageHeader, 'flex items-center justify-between')}>
                    {/* Phones only: (perps) has no NavigatorBar, so open the drawer like Settings/Chat. */}
                    <div className="flex min-w-0 items-center gap-2">
                        <IconButton
                            icon={MenuIcon}
                            label={t`Menu`}
                            size="lg"
                            className="shrink-0 md:hidden"
                            onClick={() => updateSidebarOpen(true)}
                        />
                        <h1 className={cn(styles.pageTitle, 'font-bold')}>
                            <Trans>Perpetuals</Trans>
                        </h1>
                    </div>
                    <PerpsAccountHeader
                        address={accountAddress}
                        onIntent={(intent) => void handleWalletIntent(intent)}
                    />
                </header>
                <div className={cn(styles.marketBar, 'border-b border-line')}>
                    <div className={styles.marketPrimary}>
                        <PerpsMarketSelector
                            markets={markets}
                            selectedCoin={selectedCoin}
                            leverage={metricValues.leverage}
                            isLoading={isMarketsLoading}
                            description={annotationQuery.data?.description}
                            hotCoins={hotCoins}
                            onSelect={handleSelectMarket}
                            onSelectedFavoriteChange={setSelectedFavorite}
                            action={
                                <AskChatButton
                                    kind="perps"
                                    pageContext
                                    getTool={() => perpsToChatClientTool(toRawPerpsMarketName(selectedCoin))}
                                    className={styles.marketAskAi}
                                    buttonClassName={cn(styles.marketAskAiButton, 'text-main')}
                                    label={
                                        <span className={styles.marketAskAiLabel}>
                                            <Trans>Ask AI</Trans>
                                        </span>
                                    }
                                />
                            }
                        />
                        <div className={styles.mobileMarketSummary}>
                            <div className={styles.mobilePriceSummary}>
                                <span className={styles.mobilePrice}>
                                    {isMarketLoading ? (
                                        <Skeleton className="h-7 w-28" />
                                    ) : (
                                        <PerpsRollingNumber
                                            value={metricValues.mark}
                                            numericValue={metricValues.markNumeric}
                                        />
                                    )}
                                </span>
                                {isMarketLoading ? (
                                    <Skeleton className="h-5 w-20" />
                                ) : (
                                    <span
                                        className={cn(
                                            styles.mobileChange,
                                            change === undefined
                                                ? 'text-second'
                                                : change >= 0
                                                  ? 'text-success'
                                                  : 'text-fail',
                                        )}
                                    >
                                        <PerpsRollingNumber
                                            value={metricValues.change}
                                            numericValue={metricValues.changeNumeric}
                                        />
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className={styles.metricRail}>
                        <div className={cn(styles.mobileDuplicateMetric, styles.markMetric)}>
                            <PerpsMetric
                                label={<Trans>Mark</Trans>}
                                value={
                                    isMarketLoading ? (
                                        <Skeleton className="h-5 w-20" />
                                    ) : (
                                        <PerpsRollingNumber
                                            value={metricValues.mark}
                                            numericValue={metricValues.markNumeric}
                                        />
                                    )
                                }
                                valueClassName={styles.markMetricValue}
                                helpLabel={t`About Mark`}
                                description={
                                    <Trans>The fair price used for margin and liquidation calculations.</Trans>
                                }
                            />
                        </div>
                        <PerpsMetric
                            label={<Trans>Oracle</Trans>}
                            value={
                                isMarketLoading ? (
                                    <Skeleton className="h-5 w-16" />
                                ) : (
                                    <PerpsRollingNumber
                                        value={metricValues.oracle}
                                        numericValue={metricValues.oracleNumeric}
                                    />
                                )
                            }
                            valueClassName="min-w-14"
                            helpLabel={t`About Oracle`}
                            description={<Trans>The external reference price reported to Hyperliquid.</Trans>}
                        />
                        <div className={styles.mobileDuplicateMetric}>
                            <PerpsMetric
                                label={<Trans>24h Change</Trans>}
                                value={
                                    isMarketLoading ? (
                                        <Skeleton className="h-5 w-28" />
                                    ) : (
                                        <PerpsRollingNumber
                                            value={metricValues.change}
                                            numericValue={metricValues.changeNumeric}
                                        />
                                    )
                                }
                                valueClassName={cn(
                                    'min-w-28',
                                    change === undefined ? 'text-main' : change >= 0 ? 'text-success' : 'text-fail',
                                )}
                            />
                        </div>
                        <PerpsMetric
                            label={<Trans>24h Volume</Trans>}
                            value={
                                isMarketLoading ? (
                                    <Skeleton className="h-5 w-24" />
                                ) : (
                                    <PerpsRollingNumber
                                        value={metricValues.volume.display}
                                        numericValue={metricValues.volumeNumeric}
                                    />
                                )
                            }
                            valueClassName="min-w-24"
                            valueTitle={metricValues.volume.exact}
                        />
                        <PerpsMetric
                            label={<Trans>Open Interest</Trans>}
                            value={
                                isMarketLoading ? (
                                    <Skeleton className="h-5 w-24" />
                                ) : (
                                    <PerpsRollingNumber
                                        value={metricValues.interest.display}
                                        numericValue={metricValues.interestNumeric}
                                    />
                                )
                            }
                            valueClassName="min-w-24"
                            valueTitle={metricValues.interest.exact}
                            helpLabel={t`About Open Interest`}
                            description={<Trans>The notional value of currently open contracts.</Trans>}
                        />
                        <PerpsFundingMetric funding={coinInfo?.assetCtx?.funding} isLoading={isMarketLoading} />
                        <span data-testid="perps-market-metric" className="sr-only">
                            <Trans>Maximum leverage</Trans>
                            <span data-testid="perps-market-metric-value">{metricValues.leverage}</span>
                        </span>
                    </div>
                </div>
                <PerpsHotMarkets
                    hotMarkets={hotMarketsQuery.data}
                    markets={markets}
                    selectedCoin={selectedCoin}
                    isLoading={hotMarketsQuery.isPending}
                    onSelect={handleSelectMarket}
                />
                {error ? (
                    <div
                        role="status"
                        className="absolute z-20 bg-amber-50 px-4 py-1 text-xs text-second dark:bg-amber-950"
                    >
                        <Trans>Live market updates are reconnecting.</Trans>
                    </div>
                ) : null}
                <div className={styles.workspaceTabs} role="tablist" aria-label={t`Market view`}>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === 'chart'}
                        aria-controls="perps-chart-panel"
                        className={styles.workspaceTab}
                        onClick={() => setWorkspaceTab('chart')}
                    >
                        <Trans>Chart</Trans>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === 'order-book'}
                        aria-controls="perps-order-book-panel"
                        className={styles.workspaceTab}
                        onClick={() => setWorkspaceTab('order-book')}
                    >
                        <Trans>Order Book</Trans>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === 'details'}
                        aria-controls="perps-details-panel"
                        className={styles.workspaceTab}
                        onClick={() => setWorkspaceTab('details')}
                    >
                        <Trans>Details</Trans>
                    </button>
                </div>
                <div
                    className={cn(styles.workspace, {
                        [styles.workspaceDetails]: workspaceTab === 'details',
                    })}
                >
                    <div
                        id="perps-chart-panel"
                        role="tabpanel"
                        className={cn(styles.workspacePane, styles.chartPane, {
                            [styles.workspacePaneActive]: workspaceTab === 'chart',
                        })}
                    >
                        <PerpsChart
                            coin={rawCoin}
                            szDecimals={coinInfo?.szDecimals}
                            displayCoin={selectedMarketDisplayName}
                            address={accountAddress}
                            telemetryToken={telemetryToken}
                            onIntent={handleWalletIntent}
                        />
                    </div>
                    <div
                        id="perps-order-book-panel"
                        role="tabpanel"
                        className={cn(styles.workspacePane, styles.orderBookPane, {
                            [styles.workspacePaneActive]: workspaceTab === 'order-book',
                        })}
                    >
                        <PerpsOrderBook
                            coin={rawCoin}
                            szDecimals={coinInfo?.szDecimals}
                            onBuy={buyIntent}
                            onSell={sellIntent}
                            onSelectPrice={handleOrderBookPriceSelect}
                        />
                    </div>
                    {workspaceTab === 'details' ? (
                        <div
                            id="perps-details-panel"
                            role="tabpanel"
                            className={cn(styles.workspacePane, styles.marketDetailsPane, styles.workspacePaneActive)}
                        >
                            <PerpsMarketDetails
                                mark={metricValues.mark}
                                oracle={metricValues.oracle}
                                volume={metricValues.volume}
                                interest={metricValues.interest}
                                funding={coinInfo?.assetCtx?.funding}
                                description={annotationQuery.data?.description}
                                isDescriptionLoading={annotationQuery.isLoading}
                            />
                        </div>
                    ) : null}
                </div>
                <PerpsAccountPanels
                    address={accountAddress}
                    coin={toRawPerpsMarketName(selectedCoin)}
                    markPriceByCoin={markPriceByCoin}
                    tab={accountTab}
                    onTabChange={handleAccountTabChange}
                    onIntent={(intent) => void handleWalletIntent(intent)}
                    onModifyOrder={handleModifyOrder}
                    onSelectMarket={handleSelectMarket}
                />
                <div ref={tradeBarRef} className={styles.mobileTradeBar} aria-label={t`Trade actions`}>
                    <button
                        type="button"
                        className={cn(styles.mobileTradeButton, 'bg-successSolid')}
                        onClick={buyIntent}
                    >
                        <Trans>Buy/Long</Trans>
                    </button>
                    <button type="button" className={cn(styles.mobileTradeButton, 'bg-fail')} onClick={sellIntent}>
                        <Trans>Sell/Short</Trans>
                    </button>
                </div>
            </div>
        </div>
    );
}
