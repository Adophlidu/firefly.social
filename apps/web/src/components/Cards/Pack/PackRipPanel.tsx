'use client';

import type { GachaQuantity } from '@dimensiondev/renaiss/constants';
import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { formatUsdtBaseUnits } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { formatPackBuybackRate } from '@dimensiondev/renaiss/getPackBuybackRate';
import { getImageUrl } from '@dimensiondev/renaiss/isVideoUrl';
import type { CardPackWithTiers } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { RipPackButton } from '#/components/Cards/Gacha/RipPackButton.js';
import { PackInfo } from '#/components/Cards/Pack/PackInfo.js';
import { QuantityStepper } from '#/components/Cards/Pack/QuantityStepper.js';
import { CardMediaVideo } from '#/components/Cards/shared/CardMediaVideo.js';
import { CARDS_STAT_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';
import { PackStageTag } from '#/components/Cards/shared/PackStageTag.js';
import { isGachaFlowPulling, useGachaFlowStore } from '#/store/useGachaFlowStore.js';

interface PackRipPanelProps {
    pack: CardPackWithTiers;
    className?: string;
}

export const PackRipPanel = memo(function PackRipPanel({ pack, className }: PackRipPanelProps) {
    const [quantity, setQuantity] = useState<GachaQuantity>(1);
    // The quantity is part of the running pull: keep it fixed until the pull has a result.
    const isPulling = useGachaFlowStore((state) => isGachaFlowPulling(state.phase));
    const buybackRate = formatPackBuybackRate(pack);
    const price = formatUsdtBaseUnits(pack.priceInUsdt);
    const expectedValue = formatUsdCents(pack.expectedValueInUsd);

    return (
        <section className={cn('flex flex-col gap-4', className)} aria-label={pack.name}>
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-white/10 bg-[#14171A]">
                <CardMediaVideo
                    src={pack.gachaMachineVideoUrl ?? pack.packBannerVideoUrl}
                    poster={getImageUrl(pack.packBannerVideoUrl)}
                    label={pack.name}
                    className="size-full"
                />
                <div className="absolute left-2.5 top-2.5 z-10">
                    <PackStageTag stage={pack.stage} />
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                        <h2
                            className="min-w-0 break-words text-xl font-bold leading-[26px] text-main outline-none"
                            tabIndex={-1}
                            // Takes focus back from the rip animation when the rip button is disabled.
                            data-rip-focus-fallback
                        >
                            {pack.name}
                        </h2>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                            <p className="text-lg font-bold leading-[26px] text-main">
                                <Trans>{price}/pack</Trans>
                            </p>
                            <p className="flex h-7 items-center gap-1 rounded-full bg-black/[.04] px-3 text-xs font-semibold leading-4 text-third ring-1 ring-black/25 dark:bg-white/[.04] dark:ring-white/25">
                                <Trans>EV</Trans> <span className="text-main">{expectedValue}</span>
                            </p>
                        </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-2">
                        <div
                            className={cn(
                                'flex h-14 flex-col justify-center rounded-lg px-3 py-2',
                                CARDS_STAT_BACKGROUND,
                            )}
                        >
                            <dt className="text-[11px] font-medium leading-[14px] text-third">
                                <Trans>Pack contains</Trans>
                            </dt>
                            <dd className="text-base font-semibold leading-6 text-main">
                                <Trans>1 Card</Trans>
                            </dd>
                        </div>
                        <div
                            className={cn(
                                'flex h-14 flex-col justify-center rounded-lg px-3 py-2',
                                CARDS_STAT_BACKGROUND,
                            )}
                        >
                            <dt className="text-[11px] font-medium leading-[14px] text-third">
                                <Trans>Instant buyback</Trans>
                            </dt>
                            <dd className="font-mono text-base font-semibold leading-6 text-main">{buybackRate}</dd>
                        </div>
                    </dl>
                </div>

                <div className="flex items-start gap-3">
                    <QuantityStepper value={quantity} onChange={setQuantity} disabled={isPulling} />
                    <RipPackButton pack={pack} quantity={quantity} className="min-w-0 flex-1" />
                </div>

                <PackInfo description={pack.description} />
            </div>
        </section>
    );
});
