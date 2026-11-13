'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, Suspense } from 'react';

import { fireflyProfilePredictionQueryOptions } from '#/components/FireflyProfile/hooks/useFireflyPortfolioValues.js';
import { PredictionProfilePositionList } from '#/components/Prediction/PredictionProfilePositionList.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

const PLATFORM = PredictionPlatform.Polymarket;

/** Open positions of the Polymarket account behind the Firefly EVM wallet. */
export const FireflyPredictions = memo(function FireflyPredictions() {
    const { evmAddress } = useFireflyProfile();
    const { data: predictionProfile, isLoading } = useQuery(fireflyProfilePredictionQueryOptions(evmAddress));

    if (isLoading) return <Loading />;
    if (!evmAddress || !predictionProfile) {
        return <NoResultsFallback size="md" message={<Trans>No predictions yet</Trans>} />;
    }

    return (
        <Suspense fallback={<Loading />}>
            <PredictionProfilePositionList
                platform={PLATFORM}
                address={evmAddress}
                proxyAddress={predictionProfile.proxy}
                predictionProfile={predictionProfile}
            />
        </Suspense>
    );
});
