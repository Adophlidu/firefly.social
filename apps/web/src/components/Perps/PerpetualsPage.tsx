'use client';

import ArrowDownIcon from '@dimensiondev/assets/arrow-down.svg';
import {
    encodePerpsIntent,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsIntent,
    type PerpsModifyOrderIntent,
    type PerpsOrderOutcome,
    toPerpsWalletPath,
} from '@dimensiondev/iframe-bridge';
import { formatPerpsFunding, formatPerpsPercent, formatPerpsPrice } from '@dimensiondev/perps-core/utils';
import type { PerpsAddress } from '@dimensiondev/perps-react';
import { classNames } from '@dimensiondev/utils';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { useQueryState } from 'nuqs';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';

import { toPerpsMarketDisplayName, toRawPerpsMarketName } from '@/components/Perps/marketSelection.js';
import { createPerpsOrderBookIntent } from '@/components/Perps/orderBookIntent.js';
import { PerpsAccountHeader } from '@/components/Perps/PerpsAccountHeader.js';
import { PerpsAccountPanels } from '@/components/Perps/PerpsAccountPanels.js';
import {
    type PerpsAccountTab,
    perpsAccountTabParser,
    resolvePerpsMarketPath,
} from '@/components/Perps/perpsAccountTab.js';
import { PerpsChart } from '@/components/Perps/PerpsChart.js';
import { PerpsMarketSelector } from '@/components/Perps/PerpsMarketSelector.js';
import { PerpsMetric } from '@/components/Perps/PerpsMetric.js';
import { formatPerpsMarketUsd } from '@/components/Perps/perpsNumberPresentation.js';
import { PerpsOrderBook } from '@/components/Perps/PerpsOrderBook.js';
import styles from '@/components/Perps/PerpsResponsive.module.css';
import { usePerpsAccountSubscriptions } from '@/components/Perps/usePerpsAccountSubscriptions.js';
import { usePerpsMarketData } from '@/components/Perps/usePerpsMarketData.js';
import { usePerpsMutationSubscriber } from '@/components/Perps/usePerpsMutationSubscriber.js';
import { FIREFLY_WALLET_IFRAME_ID } from '@/constants/fireflyWallet.js';
import { openLoginModal } from '@/controllers/openLoginModal.js';
import { useRouter, useSearchParams } from '@/esm/navigation.js';
import { waitForAuthorization } from '@/helpers/waitForPrivyAuthorization.js';
import { useOpenFireflyWallet } from '@/hooks/useOpenFireflyWallet.js';
import { usePrivyAddresses } from '@/hooks/usePrivyAddresses.js';
import { useFireflyWalletStore } from '@/store/useFireflyWalletStore.js';
import { useFireflyProfileStore } from '@/store/useProfileStore/useFireflyProfileStore.js';

type WorkspaceTab = 'chart' | 'order-book';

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

const PerpsFundingMetric = memo(function PerpsFundingMetric({ funding }: { funding?: string }) {
    const [countdown, setCountdown] = useState('--:--:--');

    useEffect(() => {
        const updateCountdown = () => setCountdown(formatFundingCountdown(Date.now()));
        updateCountdown();
        const timer = setInterval(updateCountdown, 1_000);
        return () => clearInterval(timer);
    }, []);

    const rate = new BigNumber(funding ?? '');
    const hasRate = rate.isFinite();
    const rateText = formatPerpsFunding(funding);

    return (
        <PerpsMetric
            label={<Trans>Funding/Countdown</Trans>}
            value={
                <>
                    <span className={hasRate ? (rate.gte(0) ? 'text-success' : 'text-fail') : undefined}>
                        {rateText}
                    </span>
                    <span>{countdown}</span>
                </>
            }
            valueClassName="flex items-center gap-1"
            helpLabel={t`About Funding`}
            description={<Trans>The current hourly funding rate paid between long and short positions.</Trans>}
        />
    );
});

export const PerpetualsPage = memo(function PerpetualsPage({ coin: selectedCoin }: Props) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const openFireflyWallet = useOpenFireflyWallet();
    const selectedMarketDisplayName = toPerpsMarketDisplayName(selectedCoin);
    const { coinInfo, markets, rawCoin, error } = usePerpsMarketData(selectedCoin);
    const { evm: privyEvmAddress } = usePrivyAddresses();
    const accountAddress = privyEvmAddress as PerpsAddress | undefined;
    const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('chart');
    const [areMobileMetricsExpanded, setAreMobileMetricsExpanded] = useState(false);
    const [accountTab, setAccountTab] = useQueryState('accountTab', perpsAccountTabParser);
    const [selectedFavorite, setSelectedFavorite] = useState(false);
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

    const handleSelectMarket = useCallback(
        (coin: string) => {
            router.replace(resolvePerpsMarketPath(coin, accountTab, searchParams));
        },
        [accountTab, router, searchParams],
    );

    const handleWalletIntent = useCallback(
        async (intent: PerpsIntent) => {
            if (!useFireflyProfileStore.getState().currentProfileSession) {
                openLoginModal();
                return;
            }
            if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
            openFireflyWallet({ path: toPerpsWalletPath(intent) });
        },
        [openFireflyWallet],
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
    const markPrice = new BigNumber(coinInfo?.assetCtx?.markPx ?? '');
    const previousPrice = new BigNumber(coinInfo?.assetCtx?.prevDayPx ?? '');
    const changeAmount = markPrice.isFinite() && previousPrice.isFinite() ? markPrice.minus(previousPrice) : undefined;
    const metricValues = useMemo(() => {
        const szDecimals = coinInfo?.szDecimals;
        const formattedChangeAmount =
            changeAmount && szDecimals !== undefined
                ? `${changeAmount.gte(0) ? '+' : '-'}${formatPerpsPrice(changeAmount.abs(), szDecimals)} / `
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
            oracle: szDecimals === undefined ? '--' : formatPerpsPrice(coinInfo?.assetCtx?.oraclePx, szDecimals),
            change:
                change === undefined ? '--' : `${formattedChangeAmount}${formatPerpsPercent(change, { signed: true })}`,
            volume,
            interest,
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
            <div
                className={classNames(styles.page, 'min-h-screen w-full overflow-x-hidden bg-primaryBottom text-main')}
            >
                <header className={classNames(styles.pageHeader, 'flex items-center justify-between')}>
                    <h1 className={classNames(styles.pageTitle, 'font-bold')}>
                        <Trans>Perpetuals</Trans>
                    </h1>
                    <PerpsAccountHeader
                        address={accountAddress}
                        onIntent={(intent) => void handleWalletIntent(intent)}
                    />
                </header>
                <div className={classNames(styles.marketBar, 'border-b border-line')}>
                    <div className={styles.marketPrimary}>
                        <PerpsMarketSelector
                            markets={markets}
                            selectedCoin={selectedCoin}
                            leverage={metricValues.leverage}
                            onSelect={handleSelectMarket}
                            onSelectedFavoriteChange={setSelectedFavorite}
                        />
                        <div className={styles.mobileMarketSummary}>
                            <div className={styles.mobilePriceSummary}>
                                <span className={styles.mobilePrice}>{metricValues.mark}</span>
                                <span
                                    className={classNames(
                                        styles.mobileChange,
                                        change === undefined
                                            ? 'text-second'
                                            : change >= 0
                                              ? 'text-success'
                                              : 'text-fail',
                                    )}
                                >
                                    {metricValues.change}
                                </span>
                            </div>
                            <button
                                type="button"
                                aria-label={areMobileMetricsExpanded ? t`Hide market details` : t`Show market details`}
                                aria-expanded={areMobileMetricsExpanded}
                                aria-controls="perps-mobile-market-metrics"
                                className={styles.mobileMetricsToggle}
                                onClick={() => setAreMobileMetricsExpanded((value) => !value)}
                            >
                                <ArrowDownIcon
                                    className={classNames('size-4 transition-transform motion-reduce:transition-none', {
                                        'rotate-180': areMobileMetricsExpanded,
                                    })}
                                />
                            </button>
                        </div>
                    </div>
                    <div
                        id="perps-mobile-market-metrics"
                        className={classNames(styles.metricRail, {
                            [styles.metricRailExpanded]: areMobileMetricsExpanded,
                        })}
                    >
                        <div className={classNames(styles.mobileDuplicateMetric, styles.markMetric)}>
                            <PerpsMetric
                                label={<Trans>Mark</Trans>}
                                value={metricValues.mark}
                                valueClassName={styles.markMetricValue}
                                helpLabel={t`About Mark`}
                                description={
                                    <Trans>The fair price used for margin and liquidation calculations.</Trans>
                                }
                            />
                        </div>
                        <PerpsMetric
                            label={<Trans>Oracle</Trans>}
                            value={metricValues.oracle}
                            valueClassName="min-w-14"
                            helpLabel={t`About Oracle`}
                            description={<Trans>The external reference price reported to Hyperliquid.</Trans>}
                        />
                        <div className={styles.mobileDuplicateMetric}>
                            <PerpsMetric
                                label={<Trans>24h Change</Trans>}
                                value={metricValues.change}
                                valueClassName={classNames(
                                    'min-w-28',
                                    change === undefined ? 'text-main' : change >= 0 ? 'text-success' : 'text-fail',
                                )}
                            />
                        </div>
                        <PerpsMetric
                            label={<Trans>24h Volume</Trans>}
                            value={metricValues.volume.display}
                            valueClassName="min-w-24"
                            valueTitle={metricValues.volume.exact}
                        />
                        <PerpsMetric
                            label={<Trans>Open Interest</Trans>}
                            value={metricValues.interest.display}
                            valueClassName="min-w-24"
                            valueTitle={metricValues.interest.exact}
                            helpLabel={t`About Open Interest`}
                            description={<Trans>The notional value of currently open contracts.</Trans>}
                        />
                        <PerpsFundingMetric funding={coinInfo?.assetCtx?.funding} />
                        <span data-testid="perps-market-metric" className="sr-only">
                            <Trans>Maximum leverage</Trans>
                            <span data-testid="perps-market-metric-value">{metricValues.leverage}</span>
                        </span>
                    </div>
                </div>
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
                </div>
                <div className={styles.workspace}>
                    <div
                        id="perps-chart-panel"
                        role="tabpanel"
                        className={classNames(styles.workspacePane, {
                            [styles.workspacePaneActive]: workspaceTab === 'chart',
                        })}
                    >
                        <PerpsChart
                            coin={rawCoin}
                            szDecimals={coinInfo?.szDecimals}
                            displayCoin={selectedMarketDisplayName}
                            address={accountAddress}
                        />
                    </div>
                    <div
                        id="perps-order-book-panel"
                        role="tabpanel"
                        className={classNames(styles.workspacePane, {
                            [styles.workspacePaneActive]: workspaceTab === 'order-book',
                        })}
                    >
                        <PerpsOrderBook
                            coin={rawCoin}
                            szDecimals={coinInfo?.szDecimals}
                            markPrice={coinInfo?.assetCtx?.markPx}
                            priceDirection={change === undefined ? undefined : change >= 0 ? 'up' : 'down'}
                            onBuy={buyIntent}
                            onSell={sellIntent}
                            onSelectPrice={handleOrderBookPriceSelect}
                        />
                    </div>
                </div>
                <PerpsAccountPanels
                    address={accountAddress}
                    markPriceByCoin={markPriceByCoin}
                    tab={accountTab}
                    onTabChange={handleAccountTabChange}
                    onIntent={(intent) => void handleWalletIntent(intent)}
                    onModifyOrder={handleModifyOrder}
                    onSelectMarket={handleSelectMarket}
                />
                <div className={styles.mobileTradeBar} aria-label={t`Trade actions`}>
                    <button
                        type="button"
                        className={styles.mobileTradeButton}
                        style={{ backgroundColor: '#3fa336' }}
                        onClick={buyIntent}
                    >
                        <Trans>Buy/Long</Trans>
                    </button>
                    <button
                        type="button"
                        className={styles.mobileTradeButton}
                        style={{ backgroundColor: '#ff372b' }}
                        onClick={sellIntent}
                    >
                        <Trans>Sell/Short</Trans>
                    </button>
                </div>
            </div>
        </div>
    );
});
