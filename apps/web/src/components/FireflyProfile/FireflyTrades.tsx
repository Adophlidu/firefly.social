'use client';

import { NetworkType, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { Suspense } from 'react';

import { SectionErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { FireflyPillTabs } from '#/components/FireflyProfile/FireflyPillTabs.js';
import { useFireflyProfileFilter } from '#/components/FireflyProfile/hooks/useFireflyProfileFilter.js';
import { ProfilePredictionTimeline } from '#/components/Prediction/ProfilePredictionTimeline.js';
import { ChainFilter } from '#/components/Swap/ChainFilter.js';
import { ProfileTransactions } from '#/components/Transactions/ProfileTransactions.js';
import { FireflyProfileTab, FireflyTradesFilter } from '#/constants/fireflyProfile.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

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

function TradesContent({ filter }: { filter: FireflyTradesFilter }) {
    switch (filter) {
        case FireflyTradesFilter.Tokens:
            return <TokenTrades />;
        case FireflyTradesFilter.Predictions:
            return <PredictionTrades />;
        case FireflyTradesFilter.Perps:
            return <PerpsTrades />;
        default:
            safeUnreachable(filter);
            return null;
    }
}

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function FireflyTrades({ filter: routeFilter }: { filter: FireflyTradesFilter }) {
    const [filter, setFilter] = useFireflyProfileFilter(FireflyProfileTab.Trades, routeFilter);
    const { evmAddress } = useFireflyProfile();
    return (
        <>
            <FireflyPillTabs<FireflyTradesFilter>
                value={filter}
                onChange={setFilter}
                options={[
                    { value: FireflyTradesFilter.Tokens, label: <Trans>Tokens</Trans> },
                    { value: FireflyTradesFilter.Predictions, label: <Trans>Predictions</Trans> },
                    { value: FireflyTradesFilter.Perps, label: <Trans>Perps</Trans> },
                ]}
                // Token swaps are listed from the EVM wallet, so the chain filter only applies there; the
                // sub-tabs replace the wallet profile's Token / Hyperliquid type filter.
                actions={
                    filter === FireflyTradesFilter.Tokens && evmAddress ? (
                        <ChainFilter networkType={NetworkType.Ethereum} />
                    ) : null
                }
            />
            {/* Every sub-tab list suspends on a new query key (sub-tab or chain filter change); without a
                boundary here the suspension reaches the route's loading.tsx and blanks the whole profile. */}
            {/* A failed list request stays below the sub-tabs; keyed so another sub-tab starts clean. */}
            <SectionErrorBoundary key={filter}>
                <Suspense fallback={<Loading />}>
                    <TradesContent filter={filter} />
                </Suspense>
            </SectionErrorBoundary>
        </>
    );
}
