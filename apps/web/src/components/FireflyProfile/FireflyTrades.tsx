'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { FireflyPerpsFills } from '#/components/FireflyProfile/FireflyPerps.js';
import { FireflyPillTabs } from '#/components/FireflyProfile/FireflyPillTabs.js';
import { FireflyPredictions } from '#/components/FireflyProfile/FireflyPredictions.js';
import { ProfileTransactions } from '#/components/Transactions/ProfileTransactions.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

type TradesFilter = 'tokens' | 'predictions' | 'perps';

function TokenTrades() {
    const { evmAddress, solanaAddress } = useFireflyProfile();
    // ProfileTransactions reads one address; the EVM wallet carries the swaps, Solana is the fallback.
    const address = evmAddress ?? solanaAddress;
    if (!address) return <NoResultsFallback size="md" message={<Trans>No trades yet</Trans>} />;
    return <ProfileTransactions address={address} fallbackSize="md" />;
}

function TradesContent({ filter }: { filter: TradesFilter }) {
    switch (filter) {
        case 'tokens':
            return <TokenTrades />;
        case 'predictions':
            return <FireflyPredictions view="trades" />;
        case 'perps':
            return <FireflyPerpsFills />;
        default:
            safeUnreachable(filter);
            return null;
    }
}

export const FireflyTrades = memo(function FireflyTrades() {
    const [filter, setFilter] = useState<TradesFilter>('tokens');
    return (
        <>
            <FireflyPillTabs<TradesFilter>
                value={filter}
                onChange={setFilter}
                options={[
                    { value: 'tokens', label: <Trans>Tokens</Trans> },
                    { value: 'predictions', label: <Trans>Predictions</Trans> },
                    { value: 'perps', label: <Trans>Perps</Trans> },
                ]}
            />
            <TradesContent filter={filter} />
        </>
    );
});
