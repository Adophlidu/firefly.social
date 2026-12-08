'use client';

import { Hero } from '#/app/hotpot/components/Hero.js';
import { Quests } from '#/app/hotpot/components/Quests.js';
import { Roadmap } from '#/app/hotpot/components/Roadmap.js';
import { VoucherRedeemDialog } from '#/app/hotpot/components/VoucherRedeemDialog.js';
import { WinnersList } from '#/app/hotpot/components/WinnersList.js';
import { HotpotDataProvider, useHotpotData } from '#/app/hotpot/contexts/HotpotDataContext.js';

function LandingContent() {
    const { isActivityEnded } = useHotpotData();

    return (
        <>
            <header className="mx-auto max-w-7xl px-4 pt-6 pb-4 sm:px-6" data-purpose="main-header" />

            <main className="mx-auto max-w-7xl space-y-6 px-[30px] py-6 sm:space-y-20 sm:px-6 sm:py-10">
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
