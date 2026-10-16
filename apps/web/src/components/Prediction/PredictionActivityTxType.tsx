'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { PolymarketBetType } from '@dimensiondev/enums';
import { DiceIcon } from '@dimensiondev/icons/DiceIcon';
import { TagIcon } from '@dimensiondev/icons/TagIcon';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { PredictionPlatformName } from '@dimensiondev/ui/PredictionPlatformName';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import type { PropsWithChildren } from 'react';

import { toFixedTrimmed } from '#/helpers/polymarket.js';

interface Props {
    type: PolymarketBetType;
    usdcSize: string;
    platform: PredictionPlatform;
}

export function PredictionActivityTxType({ type, platform, children, usdcSize }: PropsWithChildren<Props>) {
    switch (type) {
        case PolymarketBetType.Buy:
            return (
                <div className="text-sm font-normal">
                    <Trans>
                        <ActivityCellActionTag className="mr-1 !inline-flex" icon={<DiceIcon width={12} height={12} />}>
                            Made a prediction
                        </ActivityCellActionTag>
                        <span>
                            worth ${toFixedTrimmed(+usdcSize, 2)} at <PredictionPlatformName platform={platform} />
                        </span>
                    </Trans>
                    {children}
                </div>
            );
        case PolymarketBetType.Sell:
            return (
                <div className="text-sm font-normal">
                    <Trans>
                        <ActivityCellActionTag className="mr-1 !inline-flex" icon={<TagIcon width={12} height={12} />}>
                            Sold a position
                        </ActivityCellActionTag>
                        <span>
                            worth ${toFixedTrimmed(+usdcSize, 2)} at <PredictionPlatformName platform={platform} />
                        </span>
                    </Trans>
                    {children}
                </div>
            );
        default:
            safeUnreachable(type);
            return null;
    }
}
