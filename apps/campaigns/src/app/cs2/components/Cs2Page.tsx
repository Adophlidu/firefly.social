'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useMedia } from 'react-use';

import { Bracket } from '#/app/cs2/components/Bracket/Bracket.js';
import { Hero } from '#/app/cs2/components/Hero.js';
import { Leaderboard } from '#/app/cs2/components/Leaderboard.js';
import { MyRewards } from '#/app/cs2/components/MyRewards.js';
import { MyRewardsDialog } from '#/app/cs2/components/MyRewardsDialog.js';
import { RoadTitle } from '#/app/cs2/components/RoadTitle.js';
import { Rules } from '#/app/cs2/components/Rules.js';
import { ArrowLeftIcon, TopBar } from '#/app/cs2/components/TopBar.js';
import { useAccountProfile } from '#/app/cs2/hooks/campaignHooks.js';
import { useGlobalData } from '#/app/cs2/hooks/useGlobalData.js';
import heroBackground from '#/app/cs2/images/hero-bg.jpg';

/**
 * The event page. Before the start the leaderboard and My Rewards are hidden;
 * once live, only joined users get the pinned leaderboard row and My Rewards.
 */
export function Cs2Page() {
    const t = useTranslations('cs2.rewards');
    const { activityStatus, joined } = useGlobalData();
    const { data: profile } = useAccountProfile();
    const [view, setView] = useState<'event' | 'rewards'>('event');
    // Same `sm` breakpoint the TopBar switches layout on: modal on desktop, full page on mobile.
    const desktop = useMedia('(min-width: 640px)', false);

    const started = activityStatus !== 'not_started';
    const showPersonal = started && joined;

    if (view === 'rewards' && showPersonal && !desktop) {
        return (
            <main className="min-h-screen w-full bg-[#f8f7f9]">
                <header className="sticky top-0 z-10 mx-auto flex h-11 w-full max-w-[480px] items-center justify-center bg-[#f8f7f9]/80 px-4 backdrop-blur-md">
                    <button
                        type="button"
                        aria-label={t('back')}
                        onClick={() => setView('event')}
                        className="absolute left-4 p-0.5 text-[#181818]"
                    >
                        <ArrowLeftIcon />
                    </button>
                    <h1 className="font-inter text-lg leading-6 font-semibold text-[#181818]">{t('title')}</h1>
                </header>
                <MyRewards />
            </main>
        );
    }

    return (
        <main className="relative min-h-screen w-full overflow-x-hidden">
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-[1100px] [mask-image:linear-gradient(to_bottom,black_55%,transparent)] bg-cover bg-top opacity-90"
                style={{ backgroundImage: `url(${heroBackground.src})` }}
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
            {view === 'rewards' && showPersonal && desktop ? (
                <MyRewardsDialog onClose={() => setView('event')} />
            ) : null}
        </main>
    );
}
