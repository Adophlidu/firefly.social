'use client';

import { PolymarketBetType } from '@dimensiondev/enums';
import { DiceIcon } from '@dimensiondev/icons/DiceIcon';
import { TagIcon } from '@dimensiondev/icons/TagIcon';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { toFixedTrimmed } from '#/helpers/polymarket.js';

interface Props {
    type: PolymarketBetType;
    usdcSize: string;
    /** Price per share, 0–1. */
    price: string;
    /** The outcome pill, e.g. a green "Yes" or a team-colored "CLE". */
    outcome: ReactNode;
}

function floor(num: number) {
    return Number.isNaN(num) ? 0 : Math.floor(num);
}

/** The action sentence of a prediction activity: "[Bought] $500.20 [Yes] at 50¢". */
export function PredictionActivityTxType({ type, usdcSize, price, outcome }: Props) {
    const amount = `$${toFixedTrimmed(+usdcSize, 2)}`;
    const cents = `${floor(+price * 100)}¢`;

    switch (type) {
        case PolymarketBetType.Buy:
            return (
                <div className="text-sm font-normal leading-7 text-lightMain">
                    <Trans>
                        <ActivityCellActionTag className="mr-1 !inline-flex" icon={<DiceIcon width={12} height={12} />}>
                            Bought
                        </ActivityCellActionTag>
                        {amount} {outcome} at {cents}
                    </Trans>
                </div>
            );
        case PolymarketBetType.Sell:
            return (
                <div className="text-sm font-normal leading-7 text-lightMain">
                    <Trans>
                        <ActivityCellActionTag className="mr-1 !inline-flex" icon={<TagIcon width={12} height={12} />}>
                            Sold
                        </ActivityCellActionTag>
                        {amount} {outcome} at {cents}
                    </Trans>
                </div>
            );
        default:
            safeUnreachable(type);
            return null;
    }
}
