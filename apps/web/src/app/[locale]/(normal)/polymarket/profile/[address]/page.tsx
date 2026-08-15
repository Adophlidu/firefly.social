import { PredictionPlatform } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { cacheLife } from 'next/cache.js';

import { PredictionProfileDetailContent } from '#/components/Prediction/PredictionProfileDetailContent.js';

interface Props extends LayoutProps<{
    address: string;
}> {}

async function CachedPredictionProfile({ address }: { address: string }) {
    'use cache';
    cacheLife({ revalidate: 60 });
    return <PredictionProfileDetailContent address={address} platform={PredictionPlatform.Polymarket} />;
}

export default async function PolymarketProfilePage(props: Props) {
    const { address } = await props.params;

    return <CachedPredictionProfile address={address} />;
}
