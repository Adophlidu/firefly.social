'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute } from '@dimensiondev/enums';
import { useIsLarge, useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDoubleLeftIcon } from '@dimensiondev/icons/ChevronDoubleLeftIcon';
import { ChevronDoubleRightIcon } from '@dimensiondev/icons/ChevronDoubleRightIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { OrderBookMenuCollapsedIcon } from '@dimensiondev/icons/OrderBookMenuCollapsedIcon';
import { OrderBookMenuExpandedIcon } from '@dimensiondev/icons/OrderBookMenuExpandedIcon';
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
import { ActionButton } from '@dimensiondev/ui/ActionButton';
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
import {
    type CSSProperties,
    type KeyboardEvent as ReactKeyboardEvent,
    memo,
    type PointerEvent as ReactPointerEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { getFirstScreenRows } from '#/components/Perps/getFirstScreenRows.js';
import { usePerpsFavorites } from '#/components/Perps/hooks/usePerpsFavorites.js';
import { toPerpsCoinDisplayName, toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';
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
import { PerpsCompactLeaderboard } from '#/components/Perps/PerpsCompactLeaderboard.js';
import { PerpsFundingPopover, PerpsFundingSheet } from '#/components/Perps/PerpsFundingPanel.js';
import { PerpsGlobalSearch } from '#/components/Perps/PerpsGlobalSearch.js';
import { PerpsHotMarkets } from '#/components/Perps/PerpsHotMarkets.js';
import { fetchPerpsHotMarkets, PERPS_HOT_MARKETS_REFRESH_MS } from '#/components/Perps/perpsHotMarketsQuery.js';
import { PerpsInfoPanel } from '#/components/Perps/PerpsInfoPanel.js';
import {
    type PerpsInfoTab,
    readPerpsLayoutPreferences,
    writePerpsLayoutPreferences,
} from '#/components/Perps/perpsLayoutPreferences.js';
import { PerpsLiveTradesPanel } from '#/components/Perps/PerpsLiveTradesPanel.js';
import { PerpsMarketSelector } from '#/components/Perps/PerpsMarketSelector.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsOrderBook } from '#/components/Perps/PerpsOrderBook.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { PerpsRollingNumber } from '#/components/Perps/PerpsRollingNumber.js';
import { PerpsTakes } from '#/components/Perps/PerpsTakes.js';
import { perpsTradeParser } from '#/components/Perps/perpsTradeParam.js';
import { perpsTraderParser } from '#/components/Perps/perpsTraderOverlay.js';
import { usePerpsAccountSubscriptions } from '#/components/Perps/usePerpsAccountSubscriptions.js';
import { usePerpsMarketData } from '#/components/Perps/usePerpsMarketData.js';
import { usePerpsMutationSubscriber } from '#/components/Perps/usePerpsMutationSubscriber.js';
import { TakesFilterButton } from '#/components/Takes/TakesFilterButton.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import { markOrderPanelOpenedByTerminal } from '#/helpers/perpsOrderPanel.js';
import { perpsToChatClientTool } from '#/helpers/toChatClientTool.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useIsWalletAttached } from '#/hooks/useDockLayout.js';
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
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

type WorkspaceTab = 'chart' | 'order-book' | 'trades' | 'takes' | 'leaderboard' | 'details';

const ACCOUNT_PANEL_HEIGHT_STORAGE_KEY = 'firefly:perps:account-panel-height';
/** Heights of the Trades and Leaderboard panels' own header and rows, see `getFirstScreenRows`. */
const TRADES_LAYOUT = { headerHeight: 74, rowHeight: 46 };
const LEADERBOARD_LAYOUT = { headerHeight: 53, rowHeight: 45 };
/** Switching market remounts the page; the trader who compares order books stays on that tab. */
let lastWorkspaceTab: WorkspaceTab = 'chart';
const DEFAULT_ACCOUNT_PANEL_HEIGHT = 200;
const MIN_ACCOUNT_PANEL_HEIGHT = 140;
/** From here the page is the terminal (PerpsResponsive.module.css), with a column for the open order panel. */
const ORDER_PANEL_COLUMN_QUERY = '(min-width: 1280px)';
/** From here the chart keeps a useful width with the order book and the order panel both open. */
const ORDER_BOOK_DEFAULT_OPEN_QUERY = '(min-width: 1680px)';
/** Under this width the info panel yields to the open order panel. */
const NARROW_TERMINAL_QUERY = '(max-width: 1679px)';
/** From here the terminal opens the order panel by itself: narrower, the chart would be left too little. */
const ORDER_PANEL_AUTO_OPEN_QUERY = '(min-width: 1440px)';
const MIN_WORKSPACE_HEIGHT = 260;
const MARKET_BAR_HEIGHT = 56;

function clampAccountPanelHeight(height: number, containerHeight?: number) {
    const maxHeight = containerHeight
        ? Math.max(MIN_ACCOUNT_PANEL_HEIGHT, containerHeight - MARKET_BAR_HEIGHT - MIN_WORKSPACE_HEIGHT)
        : 520;
    return Math.round(Math.min(maxHeight, Math.max(MIN_ACCOUNT_PANEL_HEIGHT, height)));
}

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

function useFundingCountdown() {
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

    return countdown;
}

const PerpsFundingMetric = memo(function PerpsFundingMetric({
    coin,
    funding,
    address,
    isLoading,
}: {
    coin: string;
    funding?: string;
    address?: PerpsAddress;
    isLoading: boolean;
}) {
    const countdown = useFundingCountdown();
    const rate = new BigNumber(funding ?? '');
    const hasRate = rate.isFinite();
    const rateText = formatPerpsFunding(funding);

    return (
        <PerpsFundingPopover
            coin={coin}
            funding={funding}
            countdown={countdown}
            address={address}
            renderMetric={(trigger) => (
                <PerpsMetric
                    label={trigger}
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
                />
            )}
        />
    );
});

interface PerpsMarketDetailsProps {
    coin: string;
    address?: PerpsAddress;
    mark: string;
    oracle: string;
    volume: ReturnType<typeof formatPerpsMarketUsd>;
    interest: ReturnType<typeof formatPerpsMarketUsd>;
    funding?: string;
    description?: string;
    isDescriptionLoading: boolean;
}

const PerpsMarketDetails = memo(function PerpsMarketDetails({
    coin,
    address,
    mark,
    oracle,
    volume,
    interest,
    funding,
    description,
    isDescriptionLoading,
}: PerpsMarketDetailsProps) {
    const countdown = useFundingCountdown();
    const [fundingOpen, setFundingOpen] = useState(false);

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
            <div className="px-3 pt-3">
                <ActionButton variant="secondary" size="sm" onClick={() => setFundingOpen(true)}>
                    <Trans>Funding details</Trans>
                </ActionButton>
            </div>
            <PerpsFundingSheet
                open={fundingOpen}
                onClose={() => setFundingOpen(false)}
                coin={coin}
                funding={funding}
                countdown={countdown}
                address={address}
            />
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
    const selectedCoinDisplayName = toPerpsCoinDisplayName(selectedCoin);
    const { coinInfo, isLoading: isMarketsLoading, markets, rawCoin, error } = usePerpsMarketData(selectedCoin);
    const { evm: privyEvmAddress } = usePrivyAddresses();
    const accountAddress = privyEvmAddress as PerpsAddress | undefined;
    const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(lastWorkspaceTab);
    const [infoPanelOpen, setInfoPanelOpen] = useState(true);
    const [infoTab, setInfoTab] = useState<PerpsInfoTab>('markets');
    const [orderBookOpen, setOrderBookOpen] = useState(false);
    const [accountPanelHeight, setAccountPanelHeight] = useState(DEFAULT_ACCOUNT_PANEL_HEIGHT);
    const [isResizingAccountPanel, setIsResizingAccountPanel] = useState(false);
    const tradingColumnRef = useRef<HTMLDivElement>(null);
    const resizeDragRef = useRef<{ startY: number; startHeight: number; latestHeight: number } | null>(null);
    const [accountTab, setAccountTab] = useQueryState('accountTab', perpsAccountTabParser);
    const [tradeSide, setTradeSide] = useQueryState('trade', perpsTradeParser);
    // Another trader's fills on the chart. Market switches copy the query string, so it stays on.
    const [overlayTrader, setOverlayTrader] = useQueryState('trader', perpsTraderParser);
    const clearOverlayTrader = useCallback(() => void setOverlayTrader(null), [setOverlayTrader]);
    const isLogin = useIsLoginFirefly();
    const {
        favorites,
        isFavorite,
        isLoggedIn: isFavoritesLoggedIn,
        isPending: isFavoritePending,
        toggleFavorite,
    } = usePerpsFavorites();
    const selectedFavorite = isFavorite(selectedCoin);
    const tradeBarRef = useRef<HTMLDivElement>(null);
    useMobileBottomBarInset(tradeBarRef);
    const telemetryMaxLeverage = coinInfo?.maxLeverage;
    const telemetryToken = formatPerpsTelemetryToken(selectedCoin, telemetryMaxLeverage);
    const telemetrySource = parsePerpsMarketSource(searchParams.get('source'));

    // Legacy ?accountTab=comments deep links open the Takes tab in the left info panel (desktop)
    // and workspace tabs (mobile), while the bottom account panel stays on a trading tab.
    const resolvedAccountTab: PerpsAccountTab = accountTab === PERPS_TAKES_TAB ? 'positions' : accountTab;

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
        if (accountTab === PERPS_TAKES_TAB) return;
        const eventId =
            accountTab === 'positions'
                ? EventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS
                : accountTab === 'orders'
                  ? EventId.PERPS_ORDERS_LIST_OPEN_SUCCESS
                  : EventId.PERPS_TRADING_HISTORY_OPEN_SUCCESS;
        capturePerpsEvent(eventId, { firefly_wallet_address: accountAddress });
    }, [accountAddress, accountTab]);

    const isTerminal = useIsLarge();
    const handleSelectMarket = useCallback(
        (coin: string, history?: 'replace') => {
            const nextSearchParams = new URLSearchParams(searchParams);
            nextSearchParams.set('source', 'perps detail');
            const path = resolvePerpsMarketPath(coin, resolvedAccountTab, nextSearchParams);
            // On a phone Back is the way to return to the last market; the terminal keeps its list in view.
            if (isTerminal || history === 'replace') router.replace(path);
            else router.push(path);
        },
        [isTerminal, resolvedAccountTab, router, searchParams],
    );

    const showChart = useCallback(() => {
        lastWorkspaceTab = 'chart';
        setWorkspaceTab('chart');
        window.scrollTo({ top: 0 });
    }, []);
    const handleSheetSelectMarket = useCallback(
        (coin: string) => handleSelectMarket(coin, 'replace'),
        [handleSelectMarket],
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

    // Tell the wallet which market this page shows, on arrival and on every switch.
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
            .catch(() => {});
    }, [isWalletAuthorized, selectedCoin, selectedFavorite]);

    const consumedTradeSideRef = useRef(false);
    useEffect(() => {
        if (!tradeSide || !isLogin || consumedTradeSideRef.current) return;
        consumedTradeSideRef.current = true;
        void setTradeSide(null);
        if (tradeSide === 'long') buyIntent();
        else sellIntent();
    }, [buyIntent, isLogin, sellIntent, setTradeSide, tradeSide]);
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

    const toggleOrderBook = useCallback(() => {
        setOrderBookOpen((current) => {
            writePerpsLayoutPreferences({ orderBookOpen: !current });
            return !current;
        });
    }, []);

    // Below this width the info panel, the chart and the attached order panel do not fit side by
    // side: while the order panel is attached the info panel steps aside, unless the trader asks
    // for it back. Detaching the wallet into a floating window immediately reclaims the full layout.
    const isOrderPanelOpen = useGlobalState.use.fireflyWalletIsOpen();
    const isOrderPanelAttached = useIsWalletAttached();
    const isNarrowTerminal = useMediaQuery(NARROW_TERMINAL_QUERY);
    const [infoPanelKept, setInfoPanelKept] = useState(false);
    const isInfoPanelSqueezed = isOrderPanelAttached && isNarrowTerminal && !infoPanelKept;
    const infoPanelShown = infoPanelOpen && !isInfoPanelSqueezed;
    useEffect(() => {
        if (!isOrderPanelAttached) setInfoPanelKept(false);
    }, [isOrderPanelAttached]);
    const toggleInfoPanel = useCallback(() => {
        if (isInfoPanelSqueezed) {
            setInfoPanelKept(true);
            setInfoPanelOpen(true);
            return;
        }
        setInfoPanelOpen((current) => {
            writePerpsLayoutPreferences({ infoPanelOpen: !current });
            return !current;
        });
    }, [isInfoPanelSqueezed]);

    const handleInfoTabChange = useCallback((tab: PerpsInfoTab) => {
        setInfoTab(tab);
        writePerpsLayoutPreferences({ infoTab: tab });
    }, []);

    // The panels come back the way the trader left them. Without a saved choice the order book
    // opens only where the chart stays wide next to it.
    useEffect(() => {
        const saved = readPerpsLayoutPreferences();
        if (saved.infoPanelOpen !== undefined) setInfoPanelOpen(saved.infoPanelOpen);
        if (saved.infoTab) setInfoTab(saved.infoTab);
        setOrderBookOpen(saved.orderBookOpen ?? window.matchMedia(ORDER_BOOK_DEFAULT_OPEN_QUERY).matches);
    }, []);
    // Declared after the restore above on purpose: both run when the page is shown, and the link wins.
    useEffect(() => {
        if (accountTab !== PERPS_TAKES_TAB || !FEATURE_FLAGS.takes) return;
        setInfoPanelOpen(true);
        setInfoTab('takes');
        setWorkspaceTab('takes');
    }, [accountTab]);

    // On a wide screen the order panel is part of the terminal: it opens with the page, on the
    // order form of this market, until the trader closes it there. A `?trade=` link opens it itself.
    const wasOrderPanelOpenRef = useRef(isOrderPanelOpen);
    const orderPanelOpenTriedRef = useRef(false);
    useEffect(() => {
        // A hidden page is shown again with its refs intact, and the drawer may have changed meanwhile.
        wasOrderPanelOpenRef.current = useGlobalState.getState().fireflyWalletIsOpen;
        return () => {
            // Let the page open the panel once more the next time it is shown.
            orderPanelOpenTriedRef.current = false;
        };
    }, []);
    useEffect(() => {
        if (orderPanelOpenTriedRef.current || !isLogin || !accountAddress || tradeSide) return;
        orderPanelOpenTriedRef.current = true;
        if (!window.matchMedia(ORDER_PANEL_AUTO_OPEN_QUERY).matches) return;
        if (readPerpsLayoutPreferences().orderPanelClosed) return;
        if (useGlobalState.getState().fireflyWalletIsOpen) return;
        markOrderPanelOpenedByTerminal(true);
        buyIntent();
    }, [accountAddress, buyIntent, isLogin, tradeSide]);
    useEffect(() => {
        // This render can be behind the store (the effect above has just opened the drawer, or the
        // page is being shown again): the render that follows carries the real change.
        if (useGlobalState.getState().fireflyWalletIsOpen !== isOrderPanelOpen) return;
        if (wasOrderPanelOpenRef.current === isOrderPanelOpen) return;
        wasOrderPanelOpenRef.current = isOrderPanelOpen;
        if (!window.location.pathname.includes(PageRoute.Perpetuals)) return;
        if (!isOrderPanelOpen) {
            markOrderPanelOpenedByTerminal(false);
            return;
        }
        // Opening it is a choice to have it. Closing is remembered where the trader does it (the
        // drawer's own button): a filled order, the composer and a route change close it too.
        if (window.matchMedia(ORDER_PANEL_COLUMN_QUERY).matches) {
            writePerpsLayoutPreferences({ orderPanelClosed: false });
        }
    }, [isOrderPanelOpen]);

    useEffect(() => {
        try {
            const saved = Number(window.localStorage.getItem(ACCOUNT_PANEL_HEIGHT_STORAGE_KEY));
            if (Number.isFinite(saved) && saved >= MIN_ACCOUNT_PANEL_HEIGHT) {
                setAccountPanelHeight(clampAccountPanelHeight(saved, tradingColumnRef.current?.clientHeight));
                setIsAccountPanelSized(true);
            }
        } catch {
            // Ignore storage access failures in restricted environments.
        }
    }, []);

    // An empty account panel shrinks to its minimum until the trader sizes it; a drag or an arrow
    // key starts from the height on screen, which is then theirs.
    const [isAccountPanelSized, setIsAccountPanelSized] = useState(false);
    const accountPanelSlotRef = useRef<HTMLDivElement>(null);
    const readAccountPanelHeight = useCallback(
        () => Math.round(accountPanelSlotRef.current?.getBoundingClientRect().height ?? accountPanelHeight),
        [accountPanelHeight],
    );
    const persistAccountPanelHeight = useCallback((height: number) => {
        setIsAccountPanelSized(true);

        try {
            window.localStorage.setItem(ACCOUNT_PANEL_HEIGHT_STORAGE_KEY, String(height));
        } catch {
            // Ignore storage access failures.
        }
    }, []);

    const handleResizePointerDown = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            const height = readAccountPanelHeight();
            resizeDragRef.current = { startY: event.clientY, startHeight: height, latestHeight: height };
            setAccountPanelHeight(height);
            setIsAccountPanelSized(true);
            setIsResizingAccountPanel(true);
        },
        [readAccountPanelHeight],
    );

    const handleResizePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
        const drag = resizeDragRef.current;
        if (!drag) return;
        const containerHeight = tradingColumnRef.current?.clientHeight;
        const nextHeight = clampAccountPanelHeight(drag.startHeight + (drag.startY - event.clientY), containerHeight);
        drag.latestHeight = nextHeight;
        setAccountPanelHeight(nextHeight);
    }, []);

    const handleResizePointerEnd = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            const drag = resizeDragRef.current;
            if (!drag) return;
            resizeDragRef.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
            }
            setIsResizingAccountPanel(false);
            persistAccountPanelHeight(drag.latestHeight);
        },
        [persistAccountPanelHeight],
    );

    const handleResizeReset = useCallback(() => {
        const nextHeight = clampAccountPanelHeight(
            DEFAULT_ACCOUNT_PANEL_HEIGHT,
            tradingColumnRef.current?.clientHeight,
        );
        setAccountPanelHeight(nextHeight);
        setIsAccountPanelSized(false);

        try {
            window.localStorage.removeItem(ACCOUNT_PANEL_HEIGHT_STORAGE_KEY);
        } catch {
            // Ignore storage access failures.
        }
    }, []);

    const handleResizeKeyDown = useCallback(
        (event: ReactKeyboardEvent<HTMLDivElement>) => {
            const containerHeight = tradingColumnRef.current?.clientHeight;
            if (event.key === 'ArrowUp') {
                event.preventDefault();
                const next = clampAccountPanelHeight(readAccountPanelHeight() + 24, containerHeight);
                setAccountPanelHeight(next);
                persistAccountPanelHeight(next);
            } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                const next = clampAccountPanelHeight(readAccountPanelHeight() - 24, containerHeight);
                setAccountPanelHeight(next);
                persistAccountPanelHeight(next);
            } else if (event.key === 'Enter' || event.key === 'Home') {
                event.preventDefault();
                handleResizeReset();
            }
        },
        [handleResizeReset, persistAccountPanelHeight, readAccountPanelHeight],
    );

    const mobileWorkspaceTabs = useMemo(
        () => [
            { id: 'chart' as const, label: <Trans>Chart</Trans>, controls: 'perps-chart-panel' },
            { id: 'order-book' as const, label: <Trans>Order Book</Trans>, controls: 'perps-order-book-panel' },
            { id: 'trades' as const, label: <Trans>Trades</Trans>, controls: 'perps-trades-panel' },
            ...(FEATURE_FLAGS.takes
                ? [{ id: 'takes' as const, label: <Trans>Takes</Trans>, controls: 'perps-takes-panel' }]
                : []),
            { id: 'leaderboard' as const, label: <Trans>Leaderboard</Trans>, controls: 'perps-leaderboard-panel' },
            { id: 'details' as const, label: <Trans>Details</Trans>, controls: 'perps-details-panel' },
        ],
        [],
    );

    const globalSearchProps = {
        markets,
        selectedCoin,
        favorites,
        favoriteDisabled: isFavoritePending,
        isLoading: isMarketsLoading,
        onSelect: handleSelectMarket,
        onToggleFavorite: toggleFavorite,
    };

    return (
        <div className={styles.shell}>
            <div className={cn(styles.page, 'min-h-screen w-full overflow-x-clip bg-primaryBottom text-main')}>
                <header className={cn(styles.pageHeader, 'border-b border-line')}>
                    {/* Phones only: (perps) has no NavigatorBar, so open the drawer like Settings/Chat. */}
                    <div className="flex shrink-0 items-center gap-2">
                        <IconButton
                            icon={MenuIcon}
                            label={t`Menu`}
                            size="lg"
                            className="shrink-0 md:hidden"
                            onClick={() => updateSidebarOpen(true)}
                        />
                        <h1 className={cn(styles.pageTitle, 'font-bold')}>
                            <Trans>Perps</Trans>
                        </h1>
                        <AskChatButton
                            kind="perps"
                            pageContext
                            getTool={() => perpsToChatClientTool(toRawPerpsMarketName(selectedCoin))}
                            className={styles.marketAskAi}
                            buttonClassName={cn(styles.marketAskAiButton, 'text-main')}
                        />
                    </div>
                    <div className={styles.desktopHeaderSearch}>
                        <PerpsGlobalSearch {...globalSearchProps} />
                    </div>
                    <PerpsAccountHeader
                        address={accountAddress}
                        onIntent={(intent) => void handleWalletIntent(intent)}
                    />
                </header>

                <div className={cn(styles.mobileSearchBar, 'border-b border-line px-3 py-2')}>
                    <PerpsGlobalSearch {...globalSearchProps} />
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

                <div className={styles.desktopMain}>
                    {infoPanelShown ? (
                        <div className={styles.leftInfoPane}>
                            <PerpsInfoPanel
                                activeTab={infoTab}
                                onTabChange={handleInfoTabChange}
                                markets={markets}
                                selectedCoin={selectedCoin}
                                rawCoin={rawCoin}
                                szDecimals={coinInfo?.szDecimals}
                                hotCoins={hotCoins}
                                isMarketsLoading={isMarketsLoading}
                                favorites={favorites}
                                isLoggedIn={isFavoritesLoggedIn}
                                favoriteDisabled={isFavoritePending}
                                onSelectMarket={handleSelectMarket}
                                onToggleFavorite={toggleFavorite}
                            />
                        </div>
                    ) : null}

                    <div
                        ref={tradingColumnRef}
                        className={styles.tradingColumn}
                        data-account-panel-sized={isAccountPanelSized ? '' : undefined}
                        style={{ '--account-panel-height': `${accountPanelHeight}px` } as CSSProperties}
                    >
                        <div className={cn(styles.marketBar, 'border-b border-line')}>
                            <div className={styles.marketPrimary}>
                                <div className="flex min-w-0 items-center gap-2">
                                    <IconButton
                                        icon={infoPanelShown ? ChevronDoubleLeftIcon : ChevronDoubleRightIcon}
                                        label={infoPanelShown ? t`Collapse info panel` : t`Expand info panel`}
                                        size="sm"
                                        className={styles.infoPanelToggle}
                                        onClick={toggleInfoPanel}
                                    />
                                    <PerpsMarketSelector
                                        markets={markets}
                                        selectedCoin={selectedCoin}
                                        leverage={metricValues.leverage}
                                        isLoading={isMarketsLoading}
                                        description={annotationQuery.data?.description}
                                        hotCoins={hotCoins}
                                        favorites={favorites}
                                        selectedFavorite={selectedFavorite}
                                        isLoggedIn={isFavoritesLoggedIn}
                                        favoriteDisabled={isFavoritePending}
                                        onSelect={handleSheetSelectMarket}
                                        onToggleFavorite={toggleFavorite}
                                        caption={isMarketLoading ? undefined : t`Vol ${metricValues.volume.display}`}
                                    />
                                </div>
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
                            <div className={cn(styles.metricRail, 'no-scrollbar')}>
                                <div className={cn(styles.mobileDuplicateMetric, 'shrink-0')}>
                                    <PerpsMetric
                                        label={<Trans>Mark</Trans>}
                                        value={
                                            isMarketLoading ? (
                                                <Skeleton className="h-6 w-24" />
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
                                <div className={cn(styles.mobileDuplicateMetric, 'shrink-0')}>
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
                                            'whitespace-nowrap',
                                            change === undefined
                                                ? 'text-main'
                                                : change >= 0
                                                  ? 'text-success'
                                                  : 'text-fail',
                                        )}
                                    />
                                </div>
                                <div className={cn(styles.oracleMetric, 'shrink-0')}>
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
                                        valueClassName="whitespace-nowrap"
                                        helpLabel={t`About Oracle`}
                                        description={
                                            <Trans>The external reference price reported to Hyperliquid.</Trans>
                                        }
                                    />
                                </div>
                                <div className={cn(styles.volumeMetric, 'shrink-0')}>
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
                                        valueClassName="whitespace-nowrap"
                                        valueTitle={metricValues.volume.exact}
                                    />
                                </div>
                                <div className={cn(styles.openInterestMetric, 'shrink-0')}>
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
                                        valueClassName="whitespace-nowrap"
                                        valueTitle={metricValues.interest.exact}
                                        helpLabel={t`About Open Interest`}
                                        description={<Trans>The notional value of currently open contracts.</Trans>}
                                    />
                                </div>
                                <div className={cn(styles.fundingMetric, 'shrink-0')}>
                                    <PerpsFundingMetric
                                        coin={rawCoin}
                                        address={accountAddress}
                                        funding={coinInfo?.assetCtx?.funding}
                                        isLoading={isMarketLoading}
                                    />
                                </div>
                                <span data-testid="perps-market-metric" className="sr-only">
                                    <Trans>Maximum leverage</Trans>
                                    <span data-testid="perps-market-metric-value">{metricValues.leverage}</span>
                                </span>
                            </div>
                            <div className={styles.marketBarActions}>
                                <AskChatButton
                                    kind="perps"
                                    size="sm"
                                    getTool={() => perpsToChatClientTool(toRawPerpsMarketName(selectedCoin))}
                                    className={styles.marketBarAskAi}
                                    buttonClassName={styles.marketBarAskAiButton}
                                    label={
                                        <span className={styles.marketBarAskAiLabel}>
                                            <Trans>Ask AI</Trans>
                                        </span>
                                    }
                                />
                                <span aria-hidden className={styles.marketBarActionsDivider} />
                                <IconButton
                                    icon={InfoCircleIcon}
                                    label={t`Market details`}
                                    size="sm"
                                    tooltipProps={{ placement: 'bottom' }}
                                    tooltip={
                                        <span className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-left tabular-nums">
                                            <span>
                                                <Trans>Oracle</Trans>
                                            </span>
                                            <span className="text-right">{metricValues.oracle}</span>
                                            <span>
                                                <Trans>24h Volume</Trans>
                                            </span>
                                            <span className="text-right">{metricValues.volume.display}</span>
                                            <span>
                                                <Trans>Open Interest</Trans>
                                            </span>
                                            <span className="text-right">{metricValues.interest.display}</span>
                                            <span>
                                                <Trans>Maximum leverage</Trans>
                                            </span>
                                            <span className="text-right">{metricValues.leverage}</span>
                                        </span>
                                    }
                                />
                                <IconButton
                                    icon={orderBookOpen ? OrderBookMenuExpandedIcon : OrderBookMenuCollapsedIcon}
                                    label={orderBookOpen ? t`Hide order book` : t`Show order book`}
                                    size="sm"
                                    tooltipProps={{ placement: 'bottom' }}
                                    data-testid="perps-order-book-toggle"
                                    aria-expanded={orderBookOpen}
                                    aria-pressed={orderBookOpen}
                                    onClick={toggleOrderBook}
                                />
                                <ActionButton
                                    variant="success"
                                    size="sm"
                                    aria-label={t`Buy / Long`}
                                    className={cn(styles.marketBarTradeButton, 'min-w-[72px] px-4')}
                                    onClick={buyIntent}
                                >
                                    <Trans>Long</Trans>
                                </ActionButton>
                                <ActionButton
                                    variant="danger"
                                    size="sm"
                                    aria-label={t`Sell / Short`}
                                    className={cn(styles.marketBarTradeButton, 'min-w-[72px] px-4')}
                                    onClick={sellIntent}
                                >
                                    <Trans>Short</Trans>
                                </ActionButton>
                            </div>
                        </div>

                        <div
                            className={cn(styles.workspaceTabs, 'no-scrollbar')}
                            role="tablist"
                            aria-label={t`Market view`}
                        >
                            {mobileWorkspaceTabs.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={workspaceTab === item.id}
                                    aria-controls={item.controls}
                                    className={styles.workspaceTab}
                                    onClick={(event) => {
                                        lastWorkspaceTab = item.id;
                                        setWorkspaceTab(item.id);
                                        event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
                                    }}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <div
                            className={cn(styles.workspace, {
                                [styles.workspaceAutoHeight]: workspaceTab !== 'chart' && workspaceTab !== 'order-book',
                                [styles.workspaceFitContent]: workspaceTab === 'details',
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
                                    displayCoin={selectedCoinDisplayName}
                                    address={accountAddress}
                                    telemetryToken={telemetryToken}
                                    onIntent={handleWalletIntent}
                                    overlayAddress={overlayTrader ?? undefined}
                                    onOverlayClose={clearOverlayTrader}
                                />
                            </div>
                            {orderBookOpen || workspaceTab === 'order-book' ? (
                                <div
                                    id="perps-order-book-panel"
                                    role="tabpanel"
                                    className={cn(styles.workspacePane, styles.orderBookPane, {
                                        [styles.workspacePaneActive]: workspaceTab === 'order-book',
                                        [styles.orderBookPaneDesktopVisible]: orderBookOpen,
                                    })}
                                >
                                    <PerpsOrderBook
                                        coin={rawCoin}
                                        szDecimals={coinInfo?.szDecimals}
                                        onSelectPrice={handleOrderBookPriceSelect}
                                    />
                                </div>
                            ) : null}
                            {workspaceTab === 'trades' ? (
                                <div
                                    id="perps-trades-panel"
                                    role="tabpanel"
                                    className={cn(
                                        styles.workspacePane,
                                        styles.mobileOnlyPane,
                                        styles.workspacePaneActive,
                                    )}
                                >
                                    <PerpsLiveTradesPanel
                                        coin={rawCoin}
                                        szDecimals={coinInfo?.szDecimals}
                                        enabled
                                        pageSize={getFirstScreenRows(window.innerHeight, TRADES_LAYOUT)}
                                    />
                                </div>
                            ) : null}
                            {workspaceTab === 'takes' && FEATURE_FLAGS.takes ? (
                                <div
                                    id="perps-takes-panel"
                                    role="tabpanel"
                                    className={cn(
                                        styles.workspacePane,
                                        styles.mobileOnlyPane,
                                        styles.marketDetailsPane,
                                        styles.workspacePaneActive,
                                    )}
                                >
                                    <div className="flex h-10 items-center justify-between border-b border-line px-3">
                                        <span className="text-xs font-semibold text-second">
                                            <Trans>Market Takes</Trans>
                                        </span>
                                        <TakesFilterButton surface="perps" />
                                    </div>
                                    <PerpsTakes coin={rawCoin} />
                                </div>
                            ) : null}
                            {workspaceTab === 'leaderboard' ? (
                                <div
                                    id="perps-leaderboard-panel"
                                    role="tabpanel"
                                    className={cn(
                                        styles.workspacePane,
                                        styles.mobileOnlyPane,
                                        styles.workspacePaneActive,
                                    )}
                                >
                                    <PerpsCompactLeaderboard
                                        pageSize={getFirstScreenRows(window.innerHeight, LEADERBOARD_LAYOUT)}
                                        onShowOnChart={showChart}
                                    />
                                </div>
                            ) : null}
                            {workspaceTab === 'details' ? (
                                <div
                                    id="perps-details-panel"
                                    role="tabpanel"
                                    className={cn(
                                        styles.workspacePane,
                                        styles.mobileOnlyPane,
                                        styles.marketDetailsPane,
                                        styles.workspacePaneActive,
                                    )}
                                >
                                    <PerpsMarketDetails
                                        coin={rawCoin}
                                        address={accountAddress}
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

                        <div
                            role="separator"
                            tabIndex={0}
                            aria-orientation="horizontal"
                            aria-label={t`Resize chart and account panel`}
                            aria-valuenow={accountPanelHeight}
                            aria-valuemin={MIN_ACCOUNT_PANEL_HEIGHT}
                            title={t`Drag to resize, double-click to reset`}
                            className={cn(styles.workspaceResizeHandle, 'group')}
                            onPointerDown={handleResizePointerDown}
                            onPointerMove={handleResizePointerMove}
                            onPointerUp={handleResizePointerEnd}
                            onPointerCancel={handleResizePointerEnd}
                            onDoubleClick={handleResizeReset}
                            onKeyDown={handleResizeKeyDown}
                        >
                            <span
                                aria-hidden
                                className={cn(
                                    'h-[3px] w-8 rounded-full transition-colors',
                                    isResizingAccountPanel
                                        ? 'bg-highlight'
                                        : 'bg-secondaryLine group-hover:bg-highlight/70 group-focus-visible:bg-highlight',
                                )}
                            />
                        </div>

                        <div ref={accountPanelSlotRef} className={styles.accountPanelSlot}>
                            <PerpsAccountPanels
                                address={accountAddress}
                                markPriceByCoin={markPriceByCoin}
                                tab={resolvedAccountTab}
                                onTabChange={handleAccountTabChange}
                                onIntent={(intent) => void handleWalletIntent(intent)}
                                onModifyOrder={handleModifyOrder}
                                onSelectMarket={handleSelectMarket}
                            />
                        </div>
                    </div>
                </div>

                <div ref={tradeBarRef} className={styles.mobileTradeBar} aria-label={t`Trade actions`}>
                    <button
                        type="button"
                        className={cn(styles.mobileTradeButton, 'bg-successSolid')}
                        onClick={buyIntent}
                    >
                        <span className="shrink-0">
                            <Trans>Buy/Long</Trans>
                        </span>
                        <span className="min-w-0 truncate">{selectedCoinDisplayName}</span>
                    </button>
                    <button type="button" className={cn(styles.mobileTradeButton, 'bg-fail')} onClick={sellIntent}>
                        <span className="shrink-0">
                            <Trans>Sell/Short</Trans>
                        </span>
                        <span className="min-w-0 truncate">{selectedCoinDisplayName}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
