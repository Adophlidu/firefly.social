import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import type { PropsWithChildren } from 'react';

import { QuickActions } from '#/components/FireflyWallet/QuickActions.js';
import { SubAccountCardsRow } from '#/components/FireflyWallet/SubAccountCardsRow.js';
import { TotalAssetsCard } from '#/components/FireflyWallet/TotalAssetsCard.js';
import { normalizeWalletHomeTab, type WalletHomeTab } from '#/components/FireflyWallet/walletHomeTab.js';
import { WALLET_TAB_ITEM_CLASS_NAME, WALLET_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

/**
 * Firefly Wallets home (FW-8181): aggregated total-assets card, quick actions,
 * sub-account cards and the Crypto/Stocks/Predictions/Perps tabs.
 */
export function FireflyWalletHomePage({ children }: PropsWithChildren) {
    const navigate = useNavigate();
    const { tab } = useSearch({ from: '/_home' });
    const currentTab = normalizeWalletHomeTab(tab);
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;

    const tabs = compact([
        { id: 'crypto', label: <Trans>Crypto</Trans> },
        { id: 'stocks', label: <Trans>Stocks</Trans> },
        { id: 'predictions', label: <Trans>Predictions</Trans> },
        perpsEnabled ? { id: 'perps', label: <Trans>Perps</Trans> } : null,
    ]);

    return (
        <div className="flex w-full max-w-[800px] flex-col">
            <TotalAssetsCard />
            <QuickActions />
            <SubAccountCardsRow />
            <TabBar
                value={currentTab}
                onValueChange={(value) => {
                    if (value === 'crypto') {
                        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TOKENS_TAB_CLICK, {});
                    }
                    navigate({
                        to: '/',
                        search: (prev) => ({ ...prev, tab: value as WalletHomeTab }),
                        resetScroll: false,
                    });
                }}
                className="sticky top-0 z-10 mb-2 w-full border-b border-ui-v2-border-subtle/50 bg-ui-v2-surface-background px-4"
            >
                <TabBarList className={classNames(WALLET_TAB_LIST_CLASS_NAME, 'w-full')}>
                    {tabs.map(({ id, label }) => (
                        <TabBarItem value={id} key={id} className={WALLET_TAB_ITEM_CLASS_NAME}>
                            {label}
                        </TabBarItem>
                    ))}
                </TabBarList>
            </TabBar>
            <div className="w-full pb-4">{children}</div>
        </div>
    );
}
