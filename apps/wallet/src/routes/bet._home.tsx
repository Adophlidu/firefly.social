import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { HistoryIcon } from '@dimensiondev/icons/HistoryIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import type { ErrorPageProps } from '@dimensiondev/types';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { isZero } from '@dimensiondev/web3/numbers';
import { Trans } from '@lingui/react/macro';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { Suspense, useCallback, useEffect } from 'react';

import { BetError } from '#/components/Bet/BetError.js';
import { BetNavigationBar } from '#/components/Bet/BetNavigationBar.js';
import { HeaderLoading } from '#/components/Bet/HeaderLoading.js';
import { Confirm } from '#/components/ConfirmModal.js';
import { ErrorBoundary } from '#/components/ErrorBoundary.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioCard } from '#/components/FireflyWallet/PortfolioCard.js';
import { TransferExploreButtons } from '#/components/FireflyWallet/TransferExploreButtons.js';
import { WALLET_TAB_ITEM_CLASS_NAME, WALLET_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { InvalidPolymarketAccountError } from '#/constants/error.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useCachedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { usePolymarketBalance } from '#/hooks/usePolymarketBalance.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketUpgradeTaskQueryOptions } from '#/queries/firefly/getPolymarketUpgradeTaskQueryOptions.js';
import { getWalletPortfolioSummaryQueryOptions } from '#/queries/firefly/getWalletPortfolioSummaryQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

const POLYMARKET_HOME_POLL_MS = 10_000;

function BetHomePending() {
    return <HeaderLoading />;
}

const betHomeErrorFallback = (props: ErrorPageProps) => <BetError {...props} />;

function betHomeCatchHandler(error: Error) {
    if (!(error instanceof InvalidPolymarketAccountError)) {
        captureException(ExceptionId.UI_CRASH, error, { handler: 'ErrorBoundary' });
    }
}

export const Route = createFileRoute('/bet/_home')({
    component: BetHomeLayout,
    pendingComponent: BetHomePending,
    errorComponent: BetError,
});

function PositionsTelemetry() {
    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());

    useEffect(() => {
        if (account?.proxyAddress) {
            captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_POSITIONS_LIST_OPEN_SUCCESS, {
                proxy_wallet_address: account.proxyAddress,
            });
        }
    }, [account?.proxyAddress]);
    return null;
}

function BetHomeLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const isHistoryPage = location.pathname === '/bet/history';

    if (isHistoryPage) {
        return (
            <div className="ui-v2 flex w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
                <BetNavigationBar
                    hideActions
                    title={<Trans>History</Trans>}
                    onBack={() => navigate({ to: '/bet', replace: true })}
                    className="bg-ui-v2-surface-background"
                />
                <div className="flex min-h-[calc(100vh-44px)] w-full flex-col items-center">
                    <ErrorBoundary fallback={betHomeErrorFallback} catch={betHomeCatchHandler}>
                        <Outlet />
                    </ErrorBoundary>
                </div>
            </div>
        );
    }

    return (
        <div className="ui-v2 flex w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <BetNavigationBar className="bg-ui-v2-surface-background" />
            <PositionsTelemetry />
            <div className="flex min-h-0 w-full grow flex-col">
                <ErrorBoundary fallback={betHomeErrorFallback} catch={betHomeCatchHandler}>
                    <Suspense fallback={<HeaderLoading />}>
                        <ClientLayout />
                    </Suspense>
                    <TabNavigation />
                    <ErrorBoundary fallback={betHomeErrorFallback} catch={betHomeCatchHandler}>
                        <Outlet />
                    </ErrorBoundary>
                </ErrorBoundary>
            </div>
        </div>
    );
}

function TabNavigation() {
    const navigate = useNavigate();
    const location = useLocation();
    const pathnameInTab = location.pathname;
    const tabs = [
        { path: '/bet', label: <Trans>Positions</Trans> },
        { path: '/bet/order/open', label: <Trans>Open orders</Trans> },
    ];

    return (
        <div className="sticky top-11 z-10 mt-2 flex w-full items-center gap-4 border-b border-ui-v2-border-subtle bg-ui-v2-surface-background px-4">
            <TabBar
                className="min-w-0 flex-1"
                value={pathnameInTab}
                onValueChange={(path) => navigate({ to: path, resetScroll: false })}
            >
                <TabBarList className={classNames(WALLET_TAB_LIST_CLASS_NAME, 'flex w-full justify-normal')}>
                    {tabs.map(({ path, label }) => (
                        <TabBarItem key={path} value={path} className={WALLET_TAB_ITEM_CLASS_NAME}>
                            {label}
                        </TabBarItem>
                    ))}

                    <Link
                        to="/bet/history"
                        className="!ml-auto flex size-9 shrink-0 items-center justify-center text-main"
                    >
                        <HistoryIcon width={24} height={24} />
                    </Link>
                </TabBarList>
            </TabBar>
        </div>
    );
}

export function ClientLayout() {
    useEffect(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_ACCOUNT_OPEN_SUCCESS, {});
    }, []);

    const queryClient = useQueryClient();
    const { data } = useSuspenseQuery(getPolymarketAccountQueryOptions());
    const proxyAddress = data.proxyAddress;
    const { data: upgradeTask } = useSuspenseQuery(getPolymarketUpgradeTaskQueryOptions(proxyAddress));
    const { totalBalance, availableBalance } = usePolymarketBalance(
        proxyAddress,
        POLYMARKET_HOME_POLL_MS,
        upgradeTask?.is_upgraded ?? true,
    );

    const availableText = isZero(availableBalance) ? '$0' : formatTokenUSD(availableBalance, { minDisplay: 0.01 });

    const usdceBalance = upgradeTask?.usdce_balance ?? 0;
    const showToRelease = upgradeTask?.is_upgraded && usdceBalance > 0;
    const releaseAmountText = formatTokenUSD(usdceBalance, { minDisplay: 0.01 });

    const handleRelease = useCallback(async () => {
        const confirmed = await Confirm.call({
            title: <Trans>Assets to Release</Trans>,
            message: (
                <p className="text-sm leading-5 text-second">
                    <Trans>
                        Polymarket V2 is now live. Release your available balance of {releaseAmountText} USDC.e as pUSD
                        to keep your predictions going.
                    </Trans>
                </p>
            ),
            buttonLabel: <Trans>Release Now</Trans>,
            buttonVariants: 'primary',
        });
        if (!confirmed) return;

        try {
            await getFireflyEndpoint().polymarketV2Wrap(proxyAddress);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['polymarket-upgrade-task', proxyAddress] }),
                queryClient.invalidateQueries({ queryKey: ['getPolymarketAccount'] }),
                queryClient.invalidateQueries({ queryKey: ['polymarket-withdrawable-amount', proxyAddress] }),
            ]);
            enqueueSuccessMessage(<Trans>Done</Trans>);
        } catch {
            enqueueErrorMessage(<Trans>Failed to release</Trans>);
        }
    }, [proxyAddress, queryClient, releaseAmountText]);

    // The portfolio summary resolves the Polymarket proxy from the embedded
    // wallet address itself; pass that, not proxyAddress.
    const { evmAddress, solanaAddress } = useCachedWalletAddresses();
    const portfolioAddress = evmAddress ?? solanaAddress ?? undefined;
    const { data: predictionsAccount } = useQuery(
        getWalletPortfolioSummaryQueryOptions(portfolioAddress, 'predictions'),
    );
    const pnlValue = predictionsAccount ? Number(predictionsAccount.pnl_24h) : null;
    const pnlRate = predictionsAccount ? Number(predictionsAccount.pnl_24h_percent) / 100 : null;

    return (
        <>
            <PortfolioCard
                value={totalBalance}
                address={portfolioAddress}
                accountType="predictions"
                label={
                    <button
                        type="button"
                        className="flex cursor-pointer items-center gap-0.5"
                        onClick={() => {
                            iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                                path: `/polymarket/profile/${proxyAddress}`,
                            });
                        }}
                    >
                        <Trans>Portfolio</Trans>
                        <ChevronRightIcon width={16} height={16} className="text-ui-v2-text-disabled" />
                    </button>
                }
                labelExtra={
                    <div className="flex items-center gap-1 whitespace-nowrap text-sm leading-5">
                        <span className="font-medium text-ui-v2-text-tertiary">
                            <Trans>Available:</Trans>
                        </span>
                        <MaskedValue className="font-mono font-semibold text-ui-v2-text-primary">
                            {availableText}
                        </MaskedValue>
                    </div>
                }
                actions={<TransferExploreButtons account="predictions" explorePath="/predictions/category/trending" />}
            >
                {pnlValue !== null && pnlRate !== null ? (
                    <MaskedValue
                        className={classNames(
                            'mt-1 whitespace-nowrap font-mono text-sm font-medium leading-5',
                            pnlValue >= 0 ? 'text-ui-v2-text-success' : 'text-ui-v2-text-accent',
                        )}
                    >
                        {formatPnlUSD(pnlValue)}({formatPercentRate(pnlRate)})
                    </MaskedValue>
                ) : null}
            </PortfolioCard>
            {showToRelease ? (
                <div className="w-full px-4">
                    <button
                        type="button"
                        className="flex w-full items-center justify-between border-y border-line py-3"
                        onClick={handleRelease}
                    >
                        <span className="flex items-center gap-1 text-[13px]">
                            <span className="mx-0.5 inline-block size-[5px] bg-[#ffb100] text-base leading-5" />
                            <Trans>
                                <span className="text-[13px] font-semibold text-main">{releaseAmountText}</span>
                                <span className="text-[13px] text-second">to release</span>
                            </Trans>
                        </span>
                        <ChevronRightIcon width={16} height={16} className="text-second" />
                    </button>
                </div>
            ) : null}
        </>
    );
}
