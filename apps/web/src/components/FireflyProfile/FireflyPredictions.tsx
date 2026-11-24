'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, Suspense } from 'react';

import { FireflyPredictionPositions } from '#/components/FireflyProfile/FireflyPredictionPositions.js';
import {
    fireflyProfilePredictionQueryOptions,
    useFireflyProfilePredictionsProxy,
} from '#/components/FireflyProfile/hooks/useFireflyPortfolioValues.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

/** Open positions of the Polymarket account behind the Firefly EVM wallet. */
export const FireflyPredictions = memo(function FireflyPredictions() {
    const { uid, evmAddress } = useFireflyProfile();
    const { proxy, isLoading: isProxyLoading } = useFireflyProfilePredictionsProxy();
    const { data: predictionProfile, isLoading } = useQuery(fireflyProfilePredictionQueryOptions(proxy));

    if (isProxyLoading || isLoading) return <Loading />;
    if (!evmAddress || !predictionProfile) {
        return <NoResultsFallback size="md" message={<Trans>No predictions yet</Trans>} />;
    }

    return (
        <Suspense fallback={<Loading />}>
            <FireflyPredictionPositions
                address={evmAddress}
                predictionProfile={predictionProfile}
                fireflyAccountId={uid}
            />
        </Suspense>
    );
});
