'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const Roadmap = memo(function Roadmap() {
    return (
        <section className="space-y-8 sm:space-y-10" data-purpose="participation-roadmap" id="roadmap">
            <div className="space-y-2 text-center">
                <h2 className="font-rise text-brand-cream comic-stroke text-3xl sm:text-[70px] sm:leading-[70px]">
                    ROADMAP
                </h2>
                <p className="font-fredoka text-brand-cream text-sm font-medium sm:text-base">
                    <Trans>Four simple steps from onchain social engagement straight to Haidilao hotpot</Trans>
                </p>
            </div>

            {/* 4 Step Comic Badges */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic flex flex-col gap-3 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 01
                        </span>
                        <span className="rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-mono text-xs font-bold text-green-700">
                            <Trans>Registered ✓</Trans>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">
                        <Trans>Register for the event</Trans>
                    </h3>
                    <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                        <Trans>Sign up or log in with your Firefly account to join the Singapore offline exclusive event.</Trans>
                    </p>
                </div>

                {/* Step 2 (Active highlight) */}
                <div className="bg-brand-yellow comic-border-thick shadow-comic-lg relative flex transform flex-col gap-3 rounded-2xl border-4 p-5 md:-translate-y-2">
                    <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                        <Trans>IN PROGRESS</Trans>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-deepred rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 02
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            <Trans>2/3 done</Trans>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">
                        <Trans>Complete social quests</Trans>
                    </h3>
                    <p className="font-fredoka text-brand-border text-xs leading-relaxed font-semibold">
                        <Trans>
                            Repost the event on social platforms, follow the official channels, and comment to fire
                            up the community.
                        </Trans>
                    </p>
                </div>

                {/* Step 3 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic flex flex-col gap-3 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 03
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            <Trans>Eligibility pending</Trans>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">
                        <Trans>SG$50 voucher draw</Trans>
                    </h3>
                    <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                        <Trans>
                            Complete every quest to activate your Haidilao draw entry — three rounds of chances to
                            win a no-minimum-spend dine-in voucher.
                        </Trans>
                    </p>
                </div>

                {/* Step 4 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic flex flex-col gap-3 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 04
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            <Trans>Draw pending</Trans>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">
                        <Trans>Scan in-store to redeem hotpot</Trans>
                    </h3>
                    <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                        <Trans>
                            Show your QR code at a designated Singapore Haidilao branch (
                            <span className="font-bold">MBS, Bugis+, Marina Square</span>) to redeem your hotpot
                            discount.
                        </Trans>
                    </p>
                </div>
            </div>
        </section>
    );
});
