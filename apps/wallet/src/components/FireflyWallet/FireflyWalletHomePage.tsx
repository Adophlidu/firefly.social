import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { compact } from 'lodash-es';
import type { PropsWithChildren } from 'react';

import { QuickActions } from '#/components/FireflyWallet/QuickActions.js';
import { SubAccountCardsRow } from '#/components/FireflyWallet/SubAccountCardsRow.js';
import { TotalAssetsCard } from '#/components/FireflyWallet/TotalAssetsCard.js';
import { normalizeWalletHomeTab, type WalletHomeTab } from '#/components/FireflyWallet/walletHomeTab.js';
import { UNDERLINE_TAB_ITEM_CLASS_NAME, UNDERLINE_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

/**
 * Firefly Wallets home (FW-8181): aggregated total-assets card, quick actions,
 * sub-account cards and the Crypto/Stocks/Predictions/Collections/Perps tabs.
 */
export function FireflyWalletHomePage({ children }: PropsWithChildren) {
    const navigate = useNavigate();
    const { tab } = useSearch({ from: '/_home' });
    const currentTab = normalizeWalletHomeTab(tab);
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;
    const cardsEnabled = isCardsEnabled();

    const tabs = compact([
        { id: 'crypto', label: <Trans>Crypto</Trans> },
        { id: 'stocks', label: <Trans>Stocks</Trans> },
        { id: 'predictions', label: <Trans>Predictions</Trans> },
        // The Cards account's tab reads Collections and sits before Perps (FW-8481); its id stays `cards`.
        cardsEnabled ? { id: 'cards', label: <Trans>Collections</Trans> } : null,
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
                className="sticky top-0 z-10 mb-2 w-full border-b border-line bg-ui-v2-surface-background px-4"
            >
                {/* Five tabs fit the panel with the tighter Figma gaps (1238:36207); a longer locale scrolls here, not the page. */}
                <TabBarList className={cn(UNDERLINE_TAB_LIST_CLASS_NAME, 'no-scrollbar -ml-2 -mr-4 overflow-x-auto')}>
                    {tabs.map(({ id, label }) => (
                        <TabBarItem value={id} key={id} className={cn(UNDERLINE_TAB_ITEM_CLASS_NAME, 'shrink-0 px-2')}>
                            {label}
                        </TabBarItem>
                    ))}
                </TabBarList>
            </TabBar>
            <div className="w-full pb-4">{children}</div>
        </div>
    );
}
