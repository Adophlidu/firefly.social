import { decodePerpsIntent } from '@dimensiondev/iframe-bridge';
import { createFileRoute, useSearch } from '@tanstack/react-router';

import { PerpsAccountModeGuard } from '#/components/Perps/PerpsAccountModeGuard.js';
import { PerpsAccountPage } from '#/components/Perps/PerpsAccountPage.js';
import { PerpsOrderIntentPage } from '#/components/Perps/PerpsOrderIntentPage.js';

export const Route = createFileRoute('/perps/')({
    component: GuardedPerpsTradePage,
});

interface PerpsTradeSearch {
    kind?: string;
    coin?: string;
    direction?: 'buy' | 'sell';
    orderType?: 'market' | 'limit';
    limitPrice?: string;
    tpPrice?: string;
    slPrice?: string;
    requestId?: string;
    favorite?: string;
    token?: string;
    openId?: string;
    accountOpenTracked?: string;
}

/** The search that renders the order form rather than the account page. */
function isOrderFormSearch(
    search: PerpsTradeSearch,
): search is PerpsTradeSearch & { coin: string; direction: 'buy' | 'sell' } {
    return search.kind === 'place-order' && !!search.coin && !!search.direction;
}

function GuardedPerpsTradePage() {
    const search = useSearch({ from: '/perps/' }) as PerpsTradeSearch;
    const showsOrderForm = isOrderFormSearch(search);
    // The order form shows before funding; its submit button leads to the deposit (#11604).
    // The account checks run in the background: the page renders right away and the order form
    // gates its submit button until they settle (#11611).
    return (
        <PerpsAccountModeGuard
            background
            allowUnfunded={search.kind === 'place-order'}
            // The first order approves the service fee itself; other actions keep the approval screen.
            deferBuilderFee={showsOrderForm}
        >
            <PerpsTradePage />
        </PerpsAccountModeGuard>
    );
}

function PerpsTradePage() {
    const search = useSearch({ from: '/perps/' }) as PerpsTradeSearch;

    if (isOrderFormSearch(search)) {
        return (
            <PerpsOrderIntentPage
                key={search.coin}
                coin={search.coin}
                direction={search.direction}
                orderType={search.orderType}
                initialLimitPrice={search.limitPrice}
                requestId={search.requestId}
                favorite={search.favorite === 'true'}
                openId={search.openId}
            />
        );
    }
    if (search.kind) {
        const decoded = decodePerpsIntent(new URLSearchParams(search as Record<string, string>));
        if (decoded.ok && !['account', 'deposit', 'withdraw', 'place-order'].includes(decoded.value.kind)) {
            return (
                <PerpsAccountPage
                    intent={decoded.value as never}
                    openId={search.openId}
                    accountOpenTracked={search.accountOpenTracked === 'true'}
                />
            );
        }
    }
    return <PerpsAccountPage openId={search.openId} accountOpenTracked={search.accountOpenTracked === 'true'} />;
}
