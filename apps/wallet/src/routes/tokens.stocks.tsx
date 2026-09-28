import { createFileRoute } from '@tanstack/react-router';

import { StocksTab } from '#/components/FireflyWallet/tabs/StocksTab.js';

export const Route = createFileRoute('/tokens/stocks')({
    component: StocksPage,
});

function StocksPage() {
    return <StocksTab />;
}
