'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

function XIcon() {
    return (
        <svg fill="none" height="17" viewBox="0 0 17 17" width="17">
            <path
                d="M12.9 1.6h2.4L10.1 7.3l6.1 8.1h-4.8l-3.8-5-4.3 5H.9l5.6-6.2L.6 1.6h4.9l3.4 4.6L12.9 1.6Zm-.8 12.1h1.3L4.9 3h-1.4l8.6 10.7Z"
                fill="white"
            />
        </svg>
    );
}

function SunIcon() {
    return (
        <svg
            fill="none"
            height="17"
            viewBox="0 0 17 17"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.4"
        >
            <circle cx="8.3" cy="8.9" r="3.3" />
            <path d="M8.3 1.4v1.7M8.3 13.9v1.6M3.4 3.4l1.2 1.2M12.2 12.2l1.2 1.2M1.4 8.3h1.7M13.9 8.3h1.6M4.6 12.2l-1.2 1.2M13.4 3.4l-1.2 1.2" />
        </svg>
    );
}

function ChatIcon() {
    return (
        <svg
            fill="none"
            height="17"
            viewBox="-1 0 19 19"
            width="17"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.4"
        >
            <path d="M6.3 16.2c3.3 1.7 7.3.7 9.5-2.3s1.4-7.1-1.2-9.7-8.1-3-11.1-.8S.4 9.7 2.1 13l-1.7 4.9 5.9-1.7Z" />
            <path d="M8.3 5.5v3.4M8.3 11.1h.008" />
        </svg>
    );
}

export const Quests = memo(function Quests() {
    return (
        <section className="space-y-6 sm:space-y-10" data-purpose="quest-verification" id="quests">
            <h2 className="font-rise text-brand-cream comic-stroke text-center text-5xl leading-[60px] sm:text-[70px] sm:leading-[70px]">
                SOCIAL QUESTS
            </h2>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Quest List Card */}
                <div className="bg-brand-parchment comic-border-thick shadow-comic-lg space-y-3 rounded-[20px] p-[22px] sm:space-y-4 sm:rounded-3xl sm:p-8 lg:col-span-2">
                    <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:flex-wrap sm:gap-4 sm:text-left">
                        <div>
                            <div className="text-brand-deepred font-mono text-xs font-bold tracking-widest uppercase">
                                <Trans>QUEST GUIDE</Trans>
                            </div>
                            <h3 className="font-chango text-brand-deepred text-xl sm:text-2xl">
                                <Trans>Complete social quests and verify eligibility</Trans>
                            </h3>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <span className="text-brand-deepred font-fredoka text-xs font-medium">
                                <Trans>Progress: 0% complete</Trans>
                            </span>
                            <div className="comic-border-thick h-3 w-40 overflow-hidden rounded-full bg-gray-200">
                                <div className="bg-brand-red h-full rounded-full" style={{ width: '0%' }} />
                            </div>
                        </div>
                    </div>

                    {/* Task Items */}
                    <div className="space-y-3">
                        {/* Task 1: Twitter */}
                        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-center justify-between gap-3 rounded-[13px] p-[19px] transition hover:translate-x-0.5 sm:flex-row sm:gap-4 sm:rounded-2xl sm:p-5">
                            <div className="flex w-full items-center space-x-3">
                                <div className="border-brand-border flex size-10 flex-shrink-0 items-center justify-center rounded-[10px] border-2 bg-black sm:size-[33px] sm:rounded-xl">
                                    <XIcon />
                                </div>
                                <div className="space-y-1">
                                    <div>
                                        <h4 className="font-fredoka text-brand-border inline text-sm font-bold sm:text-base">
                                            <Trans>Share This Giveaway</Trans>
                                        </h4>
                                        <span className="ml-2 inline-block rounded bg-red-100 px-1.5 py-0.5 align-middle font-mono text-[10px] font-bold text-red-700">
                                            <Trans>Social</Trans>
                                        </span>
                                    </div>
                                    <p className="text-xs font-medium text-gray-600">
                                        <Trans>
                                            Quote our X giveaway post, mention Firefly &amp; Orb, and cross-post to 2+
                                            social platforms.
                                        </Trans>
                                    </p>
                                </div>
                            </div>
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm flex-shrink-0 rounded-[10px] bg-[#e24c4c] px-4 py-2 text-[10px] text-white hover:brightness-105 sm:rounded-xl sm:text-xs"
                                type="button"
                            >
                                <Trans>Complete it →</Trans>
                            </button>
                        </div>

                        {/* Task 2: Lens / Farcaster */}
                        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-center justify-between gap-3 rounded-[13px] p-[19px] sm:flex-row sm:gap-4 sm:rounded-2xl sm:p-5">
                            <div className="flex w-full items-center space-x-3">
                                <div className="bg-brand-purple border-brand-border flex size-10 flex-shrink-0 items-center justify-center rounded-[10px] border-2 sm:size-[33px] sm:rounded-xl">
                                    <SunIcon />
                                </div>
                                <div className="space-y-1">
                                    <div>
                                        <h4 className="font-fredoka text-brand-border inline text-sm font-bold sm:text-base">
                                            <Trans>Follow Us</Trans>
                                        </h4>
                                        <span className="ml-2 inline-block rounded bg-green-100 px-1.5 py-0.5 align-middle font-mono text-[10px] font-bold text-green-700">
                                            <Trans>Verified</Trans>
                                        </span>
                                    </div>
                                    <p className="text-xs font-medium text-gray-600">
                                        <Trans>Follow @masknetwork, @thefireflyapp, @LC, @orb_club on X.</Trans>
                                    </p>
                                </div>
                            </div>
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm flex-shrink-0 rounded-[10px] bg-[#16af4f] px-4 py-2 text-[10px] text-white hover:brightness-105 sm:rounded-xl sm:text-xs"
                                type="button"
                            >
                                <Trans>Complete it →</Trans>
                            </button>
                        </div>

                        {/* Task 3: Community */}
                        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-center justify-between gap-3 rounded-[13px] p-[19px] sm:flex-row sm:gap-4 sm:rounded-2xl sm:p-5">
                            <div className="flex w-full items-center space-x-3">
                                <div className="bg-brand-orange border-brand-border flex size-10 flex-shrink-0 items-center justify-center rounded-[10px] border-2 sm:size-[33px] sm:rounded-xl">
                                    <ChatIcon />
                                </div>
                                <div className="space-y-1">
                                    <div>
                                        <h4 className="font-fredoka text-brand-border inline text-sm font-bold sm:text-base">
                                            <Trans>Submit Your Entry</Trans>
                                        </h4>
                                        <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 align-middle font-mono text-[10px] font-bold text-amber-800">
                                            <Trans>Community</Trans>
                                        </span>
                                    </div>
                                    <p className="text-xs font-medium text-gray-600">
                                        <Trans>Reply to the X giveaway post with a link to your Firefly profile.</Trans>
                                    </p>
                                </div>
                            </div>
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm flex-shrink-0 rounded-[10px] bg-[#e57f40] px-4 py-2 text-[10px] text-white hover:brightness-105 sm:rounded-xl sm:text-xs"
                                type="button"
                            >
                                <Trans>Complete it →</Trans>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Quick Rules Comic Callout */}
                <div className="bg-brand-cream comic-border-thick shadow-comic-lg flex h-full flex-col justify-between gap-3 rounded-[20px] p-[22px] sm:gap-4 sm:rounded-3xl sm:p-6">
                    <div className="space-y-4">
                        <div className="flex items-center space-x-2">
                            <span className="text-2xl">📋</span>
                            <h4 className="font-chango text-brand-deepred text-lg">
                                <Trans>Draw participation rules</Trans>
                            </h4>
                        </div>
                        <ul className="font-fredoka space-y-3 text-xs font-semibold text-gray-800 sm:text-sm">
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">01.</span>
                                <span>
                                    <Trans>
                                        Each Firefly account gets one SG$50 voucher draw entry. Duplicate, automated, or
                                        fraudulent entries will be disqualified.
                                    </Trans>
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">02.</span>
                                <span>
                                    <Trans>
                                        Winners&apos; follow status and activity authenticity will be verified; entries
                                        that don&apos;t qualify will be replaced by backup winners.
                                    </Trans>
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">03.</span>
                                <span>
                                    <Trans>
                                        Entries are drawn randomly across three rounds, not first-come-first-served.
                                    </Trans>
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">04.</span>
                                <span>
                                    <Trans>
                                        Vouchers are valid only at the Marina Bay Sands, Bugis+, and Marina Square
                                        Haidilao branches in Singapore, and must be redeemed by October 31, 2026.
                                    </Trans>
                                </span>
                            </li>
                        </ul>
                    </div>
                    <button
                        className="bg-brand-parchment comic-border-thick flex w-full flex-shrink-0 items-center justify-center rounded-xl border-dashed p-3 text-center"
                        type="button"
                    >
                        <span className="text-brand-darkred font-mono text-xs font-bold">
                            <Trans>CONTACT US</Trans>
                        </span>
                    </button>
                </div>
            </div>
        </section>
    );
});
