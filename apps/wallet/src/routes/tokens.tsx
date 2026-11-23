import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { WalletAddressesHoverCard } from '@dimensiondev/ui/WalletAddressesHoverCard';
import { cn } from '@dimensiondev/utils/cn';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Outlet, useLocation, useNavigate } from '@tanstack/react-router';

import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioCard } from '#/components/FireflyWallet/PortfolioCard.js';
import { TransferExploreButtons } from '#/components/FireflyWallet/TransferExploreButtons.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { UNDERLINE_TAB_ITEM_CLASS_NAME, UNDERLINE_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { useCachedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';
import { getWalletPortfolioSummaryQueryOptions } from '#/queries/firefly/getWalletPortfolioSummaryQueryOptions.js';

export const Route = createFileRoute('/tokens')({
    component: TokensLayout,
});

function TokensLayout() {
    const navigate = useNavigate();
    const pathname = useLocation().pathname;
    const { data: balance = '0', isFetching: isLoading } = useTotalBalance();
    const { evmAddress, solanaAddress } = useCachedWalletAddresses();
    const portfolioAddress = evmAddress ?? solanaAddress ?? undefined;
    const { data: tokensAccount } = useQuery(getWalletPortfolioSummaryQueryOptions(portfolioAddress, 'tokens'));

    const tabs = [
        { path: '/tokens', label: <Trans>Crypto</Trans> },
        { path: '/tokens/stocks', label: <Trans>Stocks</Trans> },
        { path: '/tokens/activities', label: <Trans>Activities</Trans> },
    ];

    return (
        <div className="ui-v2 flex w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <NavigationBar
                className="sticky top-0 z-20 shrink-0 bg-ui-v2-surface-background dark:bg-ui-v2-surface-base"
                onBack={() => navigate({ to: '/', replace: true })}
            >
                <Trans>Tokens</Trans>
            </NavigationBar>
            <div className="flex w-full max-w-[800px] flex-col">
                <PortfolioCard
                    value={balance}
                    isLoading={isLoading}
                    address={portfolioAddress}
                    accountType="tokens"
                    labelExtra={
                        <WalletAddressesHoverCard
                            evmAddress={evmAddress}
                            solanaAddress={solanaAddress}
                            label={t`Wallet addresses`}
                            onCopied={() => enqueueSuccessMessage(t`Address copied`)}
                        />
                    }
                    actions={<TransferExploreButtons account="tokens" explorePath="/explore/tokens" />}
                >
                    {tokensAccount ? (
                        <MaskedValue
                            className={cn(
                                'mt-1 whitespace-nowrap font-mono text-sm font-medium leading-5',
                                Number(tokensAccount.pnl_24h) >= 0
                                    ? 'text-ui-v2-text-success'
                                    : 'text-ui-v2-text-accent',
                            )}
                        >
                            {formatPnlUSD(tokensAccount.pnl_24h)}(
                            {formatPercentRate(Number(tokensAccount.pnl_24h_percent) / 100)})
                        </MaskedValue>
                    ) : null}
                </PortfolioCard>
                <TabBar
                    value={pathname}
                    onValueChange={(path) => navigate({ to: path, resetScroll: false })}
                    className="sticky top-11 z-10 mt-2 w-full border-b border-ui-v2-border-subtle bg-ui-v2-surface-background px-4"
                >
                    <TabBarList className={cn(UNDERLINE_TAB_LIST_CLASS_NAME, 'w-full')}>
                        {tabs.map(({ path, label }) => (
                            <TabBarItem value={path} key={path} className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                                {label}
                            </TabBarItem>
                        ))}
                    </TabBarList>
                </TabBar>
                <Outlet />
            </div>
        </div>
    );
}
