'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { useSuspenseQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation.js';
import { memo, Suspense } from 'react';

import { PredictionProfileDetailView } from '#/components/Prediction/PredictionProfileDetailView.js';
import { fetchPredictionProfile } from '#/providers/firefly/prediction/fetchPredictionProfile.js';

interface Props {
    address: string;
    platform: PredictionPlatform;
}

const PredictionProfileDetailQuery = memo(function PredictionProfileDetailQuery({ address, platform }: Props) {
    const { data: predictionProfile } = useSuspenseQuery({
        queryKey: ['prediction', 'profile-detail', platform, address],
        queryFn: async () => (await fetchPredictionProfile(address, platform, true)) ?? null,
    });

    if (!predictionProfile) notFound();

    return <PredictionProfileDetailView address={address} platform={platform} predictionProfile={predictionProfile} />;
});

/** Client-side fallback for when the server missed its page-data deadline. */
export const PredictionProfileDetailClient = memo(function PredictionProfileDetailClient(props: Props) {
    return (
        <Suspense fallback={<Loading />}>
            <PredictionProfileDetailQuery {...props} />
        </Suspense>
    );
});
