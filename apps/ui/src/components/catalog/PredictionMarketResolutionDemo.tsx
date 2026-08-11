'use client';

import { BetsMarketResolveStatus } from '@dimensiondev/enums';
import { PredictionMarketResolution } from '@dimensiondev/ui/PredictionMarketResolution';

function renderStatusLabel(status: BetsMarketResolveStatus, outcomeLabel: string) {
    switch (status) {
        case BetsMarketResolveStatus.Proposed:
            return `Outcome proposed: ${outcomeLabel}`;
        case BetsMarketResolveStatus.Disputed:
            return 'Disputed';
        case BetsMarketResolveStatus.NoDisputed:
            return 'No dispute';
        case BetsMarketResolveStatus.Resolved:
            return `Final outcome: ${outcomeLabel}`;
        case BetsMarketResolveStatus.Review:
            return 'Final review';
        default:
            return null;
    }
}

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
            renderStatusLabel={renderStatusLabel}
        />
    );
}
