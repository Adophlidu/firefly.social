import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, Outlet, useLocation, useNavigate } from '@tanstack/react-router';

import { PortfolioCard } from '#/components/FireflyWallet/PortfolioCard.js';
import { TransferExploreButtons } from '#/components/FireflyWallet/TransferExploreButtons.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { WALLET_TAB_ITEM_CLASS_NAME, WALLET_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';

export const Route = createFileRoute('/tokens')({
    component: TokensLayout,
});

function TokensLayout() {
    const navigate = useNavigate();
    const pathname = useLocation().pathname;
    const { data: balance = '0', isFetching: isLoading } = useTotalBalance();

    const tabs = [
        { path: '/tokens', label: <Trans>Crypto</Trans> },
        { path: '/tokens/stocks', label: <Trans>Stocks</Trans> },
        { path: '/tokens/activities', label: <Trans>Activities</Trans> },
    ];

    return (
        <div className="flex w-full flex-1 flex-col items-center bg-pageBg dark:bg-lightBg">
            <NavigationBar
                className="sticky top-0 z-20 shrink-0 bg-pageBg dark:bg-lightBg"
                onBack={() => navigate({ to: '/', replace: true })}
            >
                <Trans>Tokens</Trans>
            </NavigationBar>
            <div className="flex w-full max-w-[800px] flex-col">
                <PortfolioCard
                    value={balance}
                    isLoading={isLoading}
                    actions={<TransferExploreButtons account="tokens" explorePath="/explore/tokens" />}
                />
                <TabBar
                    value={pathname}
                    onValueChange={(path) => navigate({ to: path, resetScroll: false })}
                    className="sticky top-11 z-10 mt-2 w-full border-b border-b-[#EAEDF0] bg-pageBg px-4 dark:border-b-line dark:bg-lightBg"
                >
                    <TabBarList className={classNames(WALLET_TAB_LIST_CLASS_NAME, 'w-full gap-5')}>
                        {tabs.map(({ path, label }) => (
                            <TabBarItem value={path} key={path} className={WALLET_TAB_ITEM_CLASS_NAME}>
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
