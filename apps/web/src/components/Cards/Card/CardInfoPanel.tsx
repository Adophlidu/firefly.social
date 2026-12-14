'use client';

import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import type { RenaissCardDetail } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { CardAttributeList } from '#/components/Cards/Card/CardAttributeList.js';
import { CardFmvPill } from '#/components/Cards/Card/CardFmvPill.js';
import { OwnerRow } from '#/components/Cards/Card/OwnerRow.js';
import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';

interface CardInfoPanelProps {
    card: RenaissCardDetail;
    className?: string;
}

export const CardInfoPanel = memo(function CardInfoPanel({ card, className }: CardInfoPanelProps) {
    const { collectible, pricing } = card;
    const bbbv = collectible.buybackBaseValueInUsd ?? pricing?.buybackBaseValueInUsd ?? null;
    // The card read carries no BBBV today and spells the FMV `fmvPriceInUsd`; show that FMV then.
    const fmv = collectible.fmvPriceInUSD ?? collectible.fmvPriceInUsd ?? null;
    const { series, title } = splitCardName(collectible.name, collectible.setName);

    return (
        <div className={cn('flex min-w-0 flex-1 flex-col gap-6 md:px-8', className)}>
            <div className="flex flex-col gap-6">
                <div className="flex flex-col items-start gap-3">
                    <div className="flex w-full flex-col">
                        {series ? <p className="text-base font-medium leading-6 text-third">{series}</p> : null}
                        <h2 className="break-words text-xl font-semibold leading-7 text-main">{title}</h2>
                    </div>
                    {bbbv || !fmv ? <BbbvPill valueInCents={bbbv} withInfo /> : <CardFmvPill valueInCents={fmv} />}
                </div>
                <OwnerRow collectible={collectible} />
            </div>
            <CardAttributeList collectible={collectible} />
        </div>
    );
});
