import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { createFileRoute, useSearch } from '@tanstack/react-router';

import { CardsTab } from '#/components/FireflyWallet/tabs/CardsTab.js';
import { PerpsTab } from '#/components/FireflyWallet/tabs/PerpsTab.js';
import { PredictionsTab } from '#/components/FireflyWallet/tabs/PredictionsTab.js';
import { StocksTab } from '#/components/FireflyWallet/tabs/StocksTab.js';
import { TokensList } from '#/components/FireflyWallet/tabs/TokensList.js';
import { normalizeWalletHomeTab } from '#/components/FireflyWallet/walletHomeTab.js';
import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';

export const Route = createFileRoute('/_home/')({
    component: HomePage,
});

export function HomePage() {
    const { tab } = useSearch({ from: '/_home' });
    const currentTab = normalizeWalletHomeTab(tab);
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;

    switch (currentTab) {
        case 'stocks':
            return <StocksTab />;
        case 'predictions':
            return <PredictionsTab />;
        case 'perps':
            return perpsEnabled ? <PerpsTab /> : <TokensList />;
        case 'cards':
            return isCardsEnabled() ? <CardsTab /> : <TokensList />;
        default:
            return <TokensList />;
    }
}
