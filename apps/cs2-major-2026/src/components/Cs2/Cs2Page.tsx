'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Bracket } from '#/components/Cs2/Bracket/Bracket.js';
import { Hero } from '#/components/Cs2/Hero.js';
import { Leaderboard } from '#/components/Cs2/Leaderboard.js';
import { MyRewards } from '#/components/Cs2/MyRewards.js';
import { RoadTitle } from '#/components/Cs2/RoadTitle.js';
import { Rules } from '#/components/Cs2/Rules.js';
import { TopBar } from '#/components/Cs2/TopBar.js';
import { useAccountProfile } from '#/hooks/useAccountProfile.js';
import { useHasJoined } from '#/hooks/useCampaign.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';

/**
 * The event page. Before the start the leaderboard and My Rewards are hidden;
 * once live, only joined users get the pinned leaderboard row and My Rewards.
 */
export function Cs2Page() {
    const t = useTranslations('cs2.rewards');
    const { activityStatus } = useGlobalData();
    const joined = useHasJoined();
    const { data: profile } = useAccountProfile();
    const [view, setView] = useState<'event' | 'rewards'>('event');

    const started = activityStatus !== 'not_started';
    const showPersonal = started && joined;

    if (view === 'rewards' && showPersonal) {
        return (
            <main className="min-h-screen w-full">
                <TopBar showRewards={false} onOpenRewards={() => {}} onBack={() => setView('event')} />
                <div className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-4 pt-4 pb-16 sm:pt-8">
                    <h1 className="font-display text-3xl font-medium tracking-[0.1em] text-white uppercase">
                        {t('title')}
                    </h1>
                    <MyRewards />
                </div>
            </main>
        );
    }

    return (
        <main className="relative min-h-screen w-full overflow-x-hidden">
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[1100px] bg-[url('/cs2-iframe/cs2-assets/hero-bg.jpg')] [mask-image:linear-gradient(to_bottom,black_55%,transparent)] bg-cover bg-top opacity-90"
            />
            <div className="relative">
                <TopBar showRewards={showPersonal} onOpenRewards={() => setView('rewards')} />
                <Hero />
                <div className="mx-auto flex w-full max-w-[1216px] flex-col gap-8 px-4 pb-24 sm:gap-10 sm:px-8">
                    <Rules />
                    <RoadTitle />
                    <Bracket />
                    {started ? <Leaderboard showMyBar={joined} nickname={profile?.nickname ?? ''} /> : null}
                </div>
            </div>
        </main>
    );
}
