'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { MarketCard } from '#/app/gta6/components/MarketCard.js';
import { GTA6_MARKETS, GTA6_MARKETS_SECTION_ID } from '#/app/gta6/constants.js';
import MarketsIcon from '#/app/gta6/images/markets.svg';

export const Markets = memo(function Markets() {
    const t = useTranslations();

    return (
        <section id={GTA6_MARKETS_SECTION_ID} className="flex w-full scroll-mt-6 flex-col gap-5">
            <div className="flex items-center gap-2">
                <MarketsIcon aria-hidden className="size-5 shrink-0" />
                <h2 className="font-chivo text-[24px] leading-[30px] font-bold tracking-[0.6px] text-white max-md:text-[20px]">
                    {t('markets.title')}
                </h2>
            </div>
            <div className="grid w-full grid-cols-1 gap-6 max-md:gap-4 min-[720px]:grid-cols-2 min-[1080px]:grid-cols-3">
                {GTA6_MARKETS.map((market, index) => (
                    <MarketCard key={market.slug} market={market} index={index} />
                ))}
            </div>
        </section>
    );
});
