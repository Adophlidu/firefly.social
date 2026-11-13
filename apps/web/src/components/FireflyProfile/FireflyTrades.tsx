'use client';

import { NetworkType, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { memo, Suspense, useState } from 'react';

import { FireflyPillTabs } from '#/components/FireflyProfile/FireflyPillTabs.js';
import { ProfilePredictionTimeline } from '#/components/Prediction/ProfilePredictionTimeline.js';
import { ChainFilter } from '#/components/Swap/ChainFilter.js';
import { ProfileTransactions } from '#/components/Transactions/ProfileTransactions.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

type TradesFilter = 'tokens' | 'predictions' | 'perps';

const SWAP_SOURCES: Array<Source.Swap | Source.Perps> = [Source.Swap];
const PERPS_SOURCES: Array<Source.Swap | Source.Perps> = [Source.Perps];

function TokenTrades() {
    const { evmAddress, solanaAddress } = useFireflyProfile();
    // ProfileTransactions reads one address; the EVM wallet carries the swaps, Solana is the fallback.
    const address = evmAddress ?? solanaAddress;
    if (!address) return <NoResultsFallback size="md" message={<Trans>No trades yet</Trans>} />;
    return <ProfileTransactions address={address} sources={SWAP_SOURCES} fallbackSize="md" />;
}

function PredictionTrades() {
    const { evmAddress } = useFireflyProfile();
    if (!evmAddress) return <NoResultsFallback size="md" message={<Trans>No predictions yet</Trans>} />;
    return <ProfilePredictionTimeline address={evmAddress} fallbackSize="md" />;
}

function PerpsTrades() {
    const { evmAddress } = useFireflyProfile();
    if (!evmAddress) return <NoResultsFallback size="md" message={<Trans>No trades yet</Trans>} />;
    return <ProfileTransactions address={evmAddress} sources={PERPS_SOURCES} fallbackSize="md" />;
}

function TradesContent({ filter }: { filter: TradesFilter }) {
    switch (filter) {
        case 'tokens':
            return <TokenTrades />;
        case 'predictions':
            return <PredictionTrades />;
        case 'perps':
            return <PerpsTrades />;
        default:
            safeUnreachable(filter);
            return null;
    }
}

export const FireflyTrades = memo(function FireflyTrades() {
    const [filter, setFilter] = useState<TradesFilter>('tokens');
    const { evmAddress } = useFireflyProfile();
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
                // Token swaps are listed from the EVM wallet, so the chain filter only applies there; the
                // sub-tabs replace the wallet profile's Token / Hyperliquid type filter.
                actions={filter === 'tokens' && evmAddress ? <ChainFilter networkType={NetworkType.Ethereum} /> : null}
            />
            {/* Every sub-tab list suspends on a new query key (sub-tab or chain filter change); without a
                boundary here the suspension reaches the route's loading.tsx and blanks the whole profile. */}
            <Suspense fallback={<Loading />}>
                <TradesContent filter={filter} />
            </Suspense>
        </>
    );
});
