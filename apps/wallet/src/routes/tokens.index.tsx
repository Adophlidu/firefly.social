import { createFileRoute } from '@tanstack/react-router';

import { TokensList } from '#/components/FireflyWallet/tabs/TokensList.js';

export const Route = createFileRoute('/tokens/')({
    component: TokensPage,
});

function TokensPage() {
    return <TokensList />;
}
