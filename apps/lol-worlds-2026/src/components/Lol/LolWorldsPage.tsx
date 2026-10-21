'use client';

import { useState } from 'react';

import { ActiveMarkets } from '#/components/Lol/ActiveMarkets.js';
import { HeroBanner } from '#/components/Lol/HeroBanner.js';
import { Leaderboard } from '#/components/Lol/Leaderboard.js';
import { MyDashboard } from '#/components/Lol/MyDashboard.js';
import { PrizeMatrix } from '#/components/Lol/PrizeMatrix.js';
import { SignupModal } from '#/components/Lol/SignupModal.js';

/**
 * Page shell: hero (full-bleed) then the 1184px content column with the four
 * content modules, plus the signup modal.
 */
export function LolWorldsPage() {
    const [signupOpen, setSignupOpen] = useState(false);
    const openSignup = () => setSignupOpen(true);

    return (
        <main className="flex min-h-svh w-full flex-col items-center bg-[#090d1e]">
            <div aria-hidden className="h-[28px] w-full shrink-0 bg-[#2547ff]" />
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
