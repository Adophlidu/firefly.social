import type { PredictionPlatform } from '@dimensiondev/enums';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { notFound } from 'next/navigation.js';

import { PredictionProfileDetailClient } from '#/components/Prediction/PredictionProfileDetailClient.js';
import { PredictionProfileDetailView } from '#/components/Prediction/PredictionProfileDetailView.js';
import { getPredictionProfileDetailPageData } from '#/providers/firefly/metadata/getPredictionProfileDetailPageData.js';

interface Props {
    address: string;
    platform: PredictionPlatform;
}

export async function PredictionProfileDetailContent({ address, platform }: Props) {
    if (!address || !isValidAddressEthereum(address)) notFound();

    const result = await getPredictionProfileDetailPageData(address, platform);
    if (result.kind === 'pending') return <PredictionProfileDetailClient address={address} platform={platform} />;
    if (result.kind === 'absent') notFound();

    return <PredictionProfileDetailView address={address} platform={platform} predictionProfile={result.profile} />;
}
