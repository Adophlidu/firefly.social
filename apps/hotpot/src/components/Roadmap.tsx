'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const Roadmap = memo(function Roadmap() {
    return (
        <section className="space-y-6 sm:space-y-10" data-purpose="participation-roadmap" id="roadmap">
            <div className="space-y-3 text-center sm:space-y-2">
                <h2 className="font-rise text-brand-cream comic-stroke text-5xl leading-[60px] sm:text-[70px] sm:leading-[70px]">
                    ROADMAP
                </h2>
                <p className="font-fredoka text-brand-cream text-base leading-6 font-medium">
                    <Trans>Four simple steps from onchain social engagement straight to Haidilao hotpot</Trans>
                </p>
            </div>

            {/* 4 Step Comic Badges */}
            <div className="grid grid-cols-1 gap-6 sm:gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic order-2 mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:order-none sm:w-full sm:gap-3 sm:rounded-2xl">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 01
                        </span>
                        <span className="rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-mono text-xs font-bold text-green-700">
                            <Trans>Registered ✓</Trans>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-[15px] leading-6 sm:text-lg">
                        <Trans>Register for the event</Trans>
                    </h3>
                    <p className="font-fredoka text-[10px] leading-4 text-gray-700 sm:text-xs sm:leading-relaxed">
                        <Trans>
                            Sign up or log in with your Firefly account to join the Singapore offline exclusive event.
                        </Trans>
                    </p>
                </div>

                {/* Step 2 (Active highlight) */}
                <div className="bg-brand-yellow comic-border-thick shadow-comic-lg relative order-1 mx-auto flex w-[264px] transform flex-col gap-2.5 rounded-[13px] border-4 p-5 sm:order-none sm:w-full sm:gap-3 sm:rounded-2xl md:-translate-y-2">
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
                    <h3 className="font-chango text-brand-deepred text-[15px] leading-6 sm:text-lg">
                        <Trans>Complete social quests</Trans>
                    </h3>
                    <p className="font-fredoka text-brand-border text-[10px] leading-4 font-semibold sm:text-xs sm:leading-relaxed">
                        <Trans>
                            Repost the event on social platforms, follow the official channels, and comment to fire up
                            the community.
                        </Trans>
                    </p>
                </div>

                {/* Step 3 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic order-3 mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 03
                        </span>
                        <span className="text-brand-deepred border-brand-border max-w-[120px] overflow-hidden rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold whitespace-nowrap">
                            <span className="animate-status-marquee">
                                <span className="pr-4">
                                    <Trans>Eligibility pending</Trans>
                                </span>
                                <span aria-hidden="true" className="pr-4">
                                    <Trans>Eligibility pending</Trans>
                                </span>
                            </span>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-[15px] leading-6 sm:text-lg">
                        <Trans>SG$50 voucher draw</Trans>
                    </h3>
                    <p className="font-fredoka text-[10px] leading-4 text-gray-700 sm:text-xs sm:leading-relaxed">
                        <Trans>
                            Complete every quest to activate your Haidilao draw entry — three rounds of chances to win a
                            no-minimum-spend dine-in voucher.
                        </Trans>
                    </p>
                </div>

                {/* Step 4 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic order-4 mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 04
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            <Trans>Draw pending</Trans>
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-[15px] leading-6 sm:text-lg">
                        <Trans>Scan in-store to redeem hotpot</Trans>
                    </h3>
                    <p className="font-fredoka text-[10px] leading-4 text-gray-700 sm:text-xs sm:leading-relaxed">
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
