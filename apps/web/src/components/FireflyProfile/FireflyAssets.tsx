'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { FireflyPerpsPositions } from '#/components/FireflyProfile/FireflyPerps.js';
import { FireflyPillTabs } from '#/components/FireflyProfile/FireflyPillTabs.js';
import { FireflyPredictions } from '#/components/FireflyProfile/FireflyPredictions.js';
import { FireflyTokenList } from '#/components/FireflyProfile/FireflyTokenList.js';

type AssetsFilter = 'crypto' | 'stocks' | 'predictions' | 'perps' | 'collections';

function AssetsContent({ filter }: { filter: AssetsFilter }) {
    switch (filter) {
        case 'crypto':
            return <FireflyTokenList stocks={false} />;
        case 'stocks':
            return <FireflyTokenList stocks />;
        case 'predictions':
            return <FireflyPredictions />;
        case 'perps':
            return <FireflyPerpsPositions />;
        case 'collections':
            // Renaiss card holdings have no endpoint yet (FW-8362: placeholder).
            return <NoResultsFallback size="md" message={<Trans>Coming soon</Trans>} />;
        default:
            safeUnreachable(filter);
            return null;
    }
}

export const FireflyAssets = memo(function FireflyAssets() {
    const [filter, setFilter] = useState<AssetsFilter>('crypto');
    return (
        <>
            <FireflyPillTabs<AssetsFilter>
                value={filter}
                onChange={setFilter}
                options={[
                    { value: 'crypto', label: <Trans>Crypto</Trans> },
                    { value: 'stocks', label: <Trans>Stocks</Trans> },
                    { value: 'predictions', label: <Trans>Predictions</Trans> },
                    { value: 'perps', label: <Trans>Perps</Trans> },
                    // Collections has no data yet (FW-8362), so it stays out of production.
                    ...(IS_PRODUCTION ? [] : [{ value: 'collections' as const, label: <Trans>Collections</Trans> }]),
                ]}
            />
            <AssetsContent filter={filter} />
        </>
    );
});
