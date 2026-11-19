import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { GTA6_MARKETS, GTA6_MARKETS_SECTION_ID } from '#/components/Gta6Event/constants.js';
import { Gta6MarketCard } from '#/components/Gta6Event/Gta6MarketCard.js';
import { Image } from '#/esm/Image.js';

export const Gta6Markets = memo(function Gta6Markets() {
    return (
        <section id={GTA6_MARKETS_SECTION_ID} className="flex w-full scroll-mt-6 flex-col gap-5">
            <div className="flex items-center gap-2">
                <Image
                    src="/image/gta6/markets.svg"
                    alt=""
                    width={20}
                    height={20}
                    unoptimized
                    loading="eager"
                    className="shrink-0"
                />
                <h2 className="font-gta6Chivo text-[24px] font-bold leading-[30px] tracking-[0.6px] text-white max-md:text-[20px]">
                    <Trans>GTA 6 Featured Prediction Markets</Trans>
                </h2>
            </div>
            <div className="grid w-full grid-cols-1 gap-6 max-md:gap-4 min-[720px]:grid-cols-2 min-[1080px]:grid-cols-3">
                {GTA6_MARKETS.map((market, index) => (
                    <Gta6MarketCard key={market.slug} market={market} index={index} />
                ))}
            </div>
        </section>
    );
});
