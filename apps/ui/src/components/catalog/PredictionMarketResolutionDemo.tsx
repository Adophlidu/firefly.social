'use client';

import { BetsMarketResolveStatus } from '@dimensiondev/enums';
import { PredictionMarketResolution } from '@dimensiondev/ui/PredictionMarketResolution';

export function PredictionMarketResolutionDemo() {
    return (
        <PredictionMarketResolution
            market={{
                statusList: [BetsMarketResolveStatus.Proposed, BetsMarketResolveStatus.Resolved],
                outcomes: [
                    { label: 'Yes', price: '0.82' },
                    { label: 'No', price: '0.18' },
                ],
            }}
        />
    );
}
