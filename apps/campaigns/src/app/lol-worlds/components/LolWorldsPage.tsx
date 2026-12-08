'use client';

import { useState } from 'react';

import { ActiveMarkets } from '#/app/lol-worlds/components/ActiveMarkets.js';
import { HeroBanner } from '#/app/lol-worlds/components/HeroBanner.js';
import { Leaderboard } from '#/app/lol-worlds/components/Leaderboard.js';
import { MyDashboard } from '#/app/lol-worlds/components/MyDashboard.js';
import { PrizeMatrix } from '#/app/lol-worlds/components/PrizeMatrix.js';
import { SignupModal } from '#/app/lol-worlds/components/SignupModal.js';
import { TopBar } from '#/app/lol-worlds/components/TopBar.js';

/**
 * Page shell: fixed top bar (back / share), hero (full-bleed) then the 1184px
 * content column with the four content modules, plus the signup modal.
 */
export function LolWorldsPage() {
    const [signupOpen, setSignupOpen] = useState(false);
    const openSignup = () => setSignupOpen(true);

    return (
        <main className="flex min-h-svh w-full flex-col items-center bg-[#090d1e]">
            <TopBar />
            <div className="w-full">
                <HeroBanner onSignup={openSignup} />
            </div>

            <div className="lol-animate-fade-up flex w-full max-w-[1184px] flex-col gap-16 px-4 py-10 sm:px-12 sm:py-16">
                <MyDashboard />
                <PrizeMatrix />
                <ActiveMarkets onSignup={openSignup} />
                <Leaderboard />
            </div>

            <SignupModal open={signupOpen} onOpenChange={setSignupOpen} />
        </main>
    );
}
