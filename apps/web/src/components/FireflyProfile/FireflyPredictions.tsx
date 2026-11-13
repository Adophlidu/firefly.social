'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, Suspense } from 'react';

import { PredictionProfilePositionList } from '#/components/Prediction/PredictionProfilePositionList.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { fetchPredictionProfile } from '#/providers/firefly/prediction/fetchPredictionProfile.js';

const PLATFORM = PredictionPlatform.Polymarket;

/** Open positions of the Polymarket account behind the Firefly EVM wallet. */
export const FireflyPredictions = memo(function FireflyPredictions() {
    const { evmAddress } = useFireflyProfile();
    const { data: predictionProfile, isLoading } = useQuery({
        queryKey: ['prediction', 'profile-detail', PLATFORM, evmAddress],
        enabled: !!evmAddress,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: async () => (await fetchPredictionProfile(evmAddress!, PLATFORM, true)) ?? null,
    });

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
