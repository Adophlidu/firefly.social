'use client';

import { useState } from 'react';

import { ActiveMarkets } from '#/components/Lol/ActiveMarkets.js';
import { FloatingRankBar } from '#/components/Lol/FloatingRankBar.js';
import { HeroBanner } from '#/components/Lol/HeroBanner.js';
import { Leaderboard } from '#/components/Lol/Leaderboard.js';
import { MyDashboard } from '#/components/Lol/MyDashboard.js';
import { PrizeMatrix } from '#/components/Lol/PrizeMatrix.js';
import { SignupModal } from '#/components/Lol/SignupModal.js';

/**
 * Page shell: hero (full-bleed) then the 1184px content column with the four
 * content modules, plus the sticky own-rank bar and the signup modal.
 */
export function LolWorldsPage() {
    const [signupOpen, setSignupOpen] = useState(false);
    const openSignup = () => setSignupOpen(true);

    return (
        <main className="flex min-h-svh w-full flex-col items-center bg-[#090d1e]">
            <div className="w-full">
                <HeroBanner onSignup={openSignup} />
            </div>

            <div className="lol-animate-fade-up flex w-full max-w-[1184px] flex-col gap-16 px-4 py-10 sm:px-12 sm:py-16">
                <MyDashboard onSignup={openSignup} />
                <PrizeMatrix />
                <ActiveMarkets onSignup={openSignup} />
                <Leaderboard />
            </div>

            <FloatingRankBar />
            <SignupModal open={signupOpen} onOpenChange={setSignupOpen} />
        </main>
    );
}
