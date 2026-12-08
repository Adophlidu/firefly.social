'use client';

import { BackBar } from '@dimensiondev/campaign/components/BackBar';
import { useTranslations } from 'next-intl';

import { Hero } from '#/app/hotpot/components/Hero.js';
import { Quests } from '#/app/hotpot/components/Quests.js';
import { Roadmap } from '#/app/hotpot/components/Roadmap.js';
import { VoucherRedeemDialog } from '#/app/hotpot/components/VoucherRedeemDialog.js';
import { WinnersList } from '#/app/hotpot/components/WinnersList.js';
import { HotpotDataProvider, useHotpotData } from '#/app/hotpot/contexts/HotpotDataContext.js';

function LandingContent() {
    const t = useTranslations();
    const { isActivityEnded } = useHotpotData();

    return (
        <>
            <BackBar
                label={t('back')}
                className="pointer-events-none h-16 px-4"
                buttonClassName="bg-brand-cream text-brand-border comic-border-thick shadow-comic-sm pointer-events-auto rounded-full"
            />
            <header className="mx-auto hidden max-w-7xl px-4 pt-6 pb-4 sm:block sm:px-6" data-purpose="main-header" />

            <main className="mx-auto max-w-7xl space-y-6 px-[30px] pt-2 pb-6 sm:space-y-20 sm:px-6 sm:py-10">
                <Hero />
                <Roadmap />
                {/* FW-8193: remove Social Quests entirely once the activity ends. */}
                {isActivityEnded ? null : <Quests />}
                <WinnersList />
            </main>

            <footer className="mx-auto max-w-7xl space-y-8 px-4 pt-12 pb-16 sm:px-6" data-purpose="site-footer" />

            <VoucherRedeemDialog />
        </>
    );
}

export default function Home() {
    return (
        <HotpotDataProvider>
            <LandingContent />
        </HotpotDataProvider>
    );
}
