'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { SectionErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { FireflyPerpsPositions } from '#/components/FireflyProfile/FireflyPerps.js';
import { FireflyPillTabs } from '#/components/FireflyProfile/FireflyPillTabs.js';
import { FireflyPredictions } from '#/components/FireflyProfile/FireflyPredictions.js';
import { FireflyTokenList } from '#/components/FireflyProfile/FireflyTokenList.js';
import { useFireflyProfileFilter } from '#/components/FireflyProfile/hooks/useFireflyProfileFilter.js';
import { FIREFLY_ASSETS_FILTERS, FireflyAssetsFilter, FireflyProfileTab } from '#/constants/fireflyProfile.js';

const FILTER_LABELS: Record<FireflyAssetsFilter, ReactNode> = {
    [FireflyAssetsFilter.Crypto]: <Trans>Crypto</Trans>,
    [FireflyAssetsFilter.Stocks]: <Trans>Stocks</Trans>,
    [FireflyAssetsFilter.Predictions]: <Trans>Predictions</Trans>,
    [FireflyAssetsFilter.Perps]: <Trans>Perps</Trans>,
    [FireflyAssetsFilter.Collections]: <Trans>Collections</Trans>,
};

function AssetsContent({ filter }: { filter: FireflyAssetsFilter }) {
    switch (filter) {
        case FireflyAssetsFilter.Crypto:
            return <FireflyTokenList stocks={false} />;
        case FireflyAssetsFilter.Stocks:
            return <FireflyTokenList stocks />;
        case FireflyAssetsFilter.Predictions:
            return <FireflyPredictions />;
        case FireflyAssetsFilter.Perps:
            return <FireflyPerpsPositions />;
        case FireflyAssetsFilter.Collections:
            // Renaiss card holdings have no endpoint yet (FW-8362: placeholder).
            return <NoResultsFallback size="md" message={<Trans>Coming soon</Trans>} />;
        default:
            safeUnreachable(filter);
            return null;
    }
}

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function FireflyAssets({ filter: routeFilter }: { filter: FireflyAssetsFilter }) {
    const [filter, setFilter] = useFireflyProfileFilter(FireflyProfileTab.Assets, routeFilter);
    return (
        <>
            <FireflyPillTabs<FireflyAssetsFilter>
                value={filter}
                onChange={setFilter}
                options={FIREFLY_ASSETS_FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))}
            />
            {/* A failed list request stays below the sub-tabs; keyed so another sub-tab starts clean. */}
            <SectionErrorBoundary key={filter}>
                <AssetsContent filter={filter} />
            </SectionErrorBoundary>
        </>
    );
}
