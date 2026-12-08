'use client';

import { BackBar } from '@dimensiondev/campaign/components/BackBar';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { Background } from '#/app/gta6/components/Background.js';
import { Hero } from '#/app/gta6/components/Hero.js';
import { Markets } from '#/app/gta6/components/Markets.js';
import { Rules } from '#/app/gta6/components/Rules.js';
import { Ticker } from '#/app/gta6/components/Ticker.js';
import { GTA6_EVENT_FALLBACK_PERIOD } from '#/app/gta6/constants.js';
import { periodQueryOptions } from '#/app/gta6/queries.js';

export const CampaignPage = memo(function CampaignPage() {
    const t = useTranslations();
    const { data: period = GTA6_EVENT_FALLBACK_PERIOD } = useQuery(periodQueryOptions);

    return (
        <div className="relative min-h-svh overflow-x-clip">
            <Background />
            <BackBar label={t('back')} className="bg-[#120e24]/80 backdrop-blur-md" />
            <main className="relative mx-auto flex w-full max-w-[1280px] flex-col gap-12 px-6 py-10 max-md:gap-8 max-md:px-4 max-md:pt-2 max-md:pb-6">
                <div className="flex w-full flex-col gap-4">
                    <Hero period={period} />
                    <Ticker />
                </div>
                <Rules endTime={period.endTime} />
                <Markets />
            </main>
        </div>
    );
});
