'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useHotpotData } from '#/contexts/HotpotDataContext.js';
import type { MeStatus } from '#/lib/api.js';

function activeStep(status: MeStatus | null | undefined): 1 | 2 | 3 | 4 {
    switch (status) {
        case 'registered':
            return 2;
        case 'eligible':
            return 3;
        case 'won':
            return 4;
        case 'ended':
            return 4;
        case 'not_registered':
        default:
            return 1;
    }
}

export const Roadmap = memo(function Roadmap() {
    const { me, activity, actionPending, register, requireLogin, isLoggedIn } = useHotpotData();
    const status = me?.status;
    const current = activeStep(status);
    const claimed = me?.claimed_task_count ?? 0;
    const total = me?.total_task_count ?? 3;
    const prizeAmount = activity?.default_prize_amount ?? 50;
    const registered =
        Boolean(me?.registered) ||
        (status !== undefined && status !== null && status !== 'not_registered' && status !== 'ended');

    const onRegister = () => {
        if (!requireLogin()) return;
        void register();
    };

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

            <div className="grid grid-cols-1 gap-6 sm:gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div
                    className={classNames(
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:order-none sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 1
                            ? 'bg-brand-yellow shadow-comic-lg relative order-1 border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic order-2',
                    )}
                >
                    {current === 1 ? (
                        <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                            <Trans>IN PROGRESS</Trans>
                        </div>
                    ) : null}
                    <div className="flex items-center justify-between">
                        <span
                            className={classNames(
                                'rounded px-2 py-0.5 font-mono text-xs font-bold text-white',
                                current === 1 ? 'bg-brand-deepred' : 'bg-brand-border',
                            )}
                        >
                            STEP 01
                        </span>
                        {registered ? (
                            <span className="rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-mono text-xs font-bold text-green-700">
                                <Trans>Registered ✓</Trans>
                            </span>
                        ) : (
                            <button
                                className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold disabled:opacity-60"
                                disabled={actionPending}
                                onClick={onRegister}
                                type="button"
                            >
                                {isLoggedIn ? <Trans>Register</Trans> : <Trans>Log in</Trans>}
                            </button>
                        )}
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

                {/* Step 2 */}
                <div
                    className={classNames(
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:order-none sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 2
                            ? 'bg-brand-yellow shadow-comic-lg relative order-1 border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic order-3',
                    )}
                >
                    {current === 2 ? (
                        <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                            <Trans>IN PROGRESS</Trans>
                        </div>
                    ) : null}
                    <div className="flex items-center justify-between">
                        <span
                            className={classNames(
                                'rounded px-2 py-0.5 font-mono text-xs font-bold text-white',
                                current === 2 ? 'bg-brand-deepred' : 'bg-brand-border',
                            )}
                        >
                            STEP 02
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            {registered ? (
                                <Trans>
                                    {claimed}/{total} done
                                </Trans>
                            ) : (
                                <Trans>Locked</Trans>
                            )}
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-[15px] leading-6 sm:text-lg">
                        <Trans>Complete social quests</Trans>
                    </h3>
                    <p
                        className={classNames(
                            'font-fredoka text-[10px] leading-4 sm:text-xs sm:leading-relaxed',
                            current === 2 ? 'text-brand-border font-semibold' : 'text-gray-700',
                        )}
                    >
                        <Trans>
                            Repost the event on social platforms, follow the official channels, and comment to fire up
                            the community.
                        </Trans>
                    </p>
                </div>

                {/* Step 3 */}
                <div
                    className={classNames(
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 3
                            ? 'bg-brand-yellow shadow-comic-lg relative order-1 border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic order-3',
                    )}
                >
                    {current === 3 ? (
                        <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                            <Trans>IN PROGRESS</Trans>
                        </div>
                    ) : null}
                    <div className="flex items-center justify-between">
                        <span
                            className={classNames(
                                'rounded px-2 py-0.5 font-mono text-xs font-bold text-white',
                                current === 3 ? 'bg-brand-deepred' : 'bg-brand-border',
                            )}
                        >
                            STEP 03
                        </span>
                        <span className="text-brand-deepred border-brand-border max-w-[120px] overflow-hidden rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold whitespace-nowrap">
                            {status === 'won' ? (
                                <Trans>Drawn</Trans>
                            ) : status === 'eligible' ? (
                                <span className="animate-status-marquee">
                                    <span className="pr-4">
                                        <Trans>Eligibility pending</Trans>
                                    </span>
                                    <span aria-hidden="true" className="pr-4">
                                        <Trans>Eligibility pending</Trans>
                                    </span>
                                </span>
                            ) : status === 'ended' ? (
                                <Trans>Ended</Trans>
                            ) : (
                                <Trans>Locked</Trans>
                            )}
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-[15px] leading-6 sm:text-lg">
                        <Trans>SG${prizeAmount} voucher draw</Trans>
                    </h3>
                    <p className="font-fredoka text-[10px] leading-4 text-gray-700 sm:text-xs sm:leading-relaxed">
                        <Trans>
                            Complete every quest to activate your Haidilao draw entry — three rounds of chances to win a
                            no-minimum-spend dine-in voucher.
                        </Trans>
                    </p>
                </div>

                {/* Step 4 */}
                <div
                    className={classNames(
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 4 && status === 'won'
                            ? 'bg-brand-yellow shadow-comic-lg relative order-1 border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic order-4',
                    )}
                >
                    {current === 4 && status === 'won' ? (
                        <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                            <Trans>READY</Trans>
                        </div>
                    ) : null}
                    <div className="flex items-center justify-between">
                        <span
                            className={classNames(
                                'rounded px-2 py-0.5 font-mono text-xs font-bold text-white',
                                current === 4 && status === 'won' ? 'bg-brand-deepred' : 'bg-brand-border',
                            )}
                        >
                            STEP 04
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            {status === 'won' ? (
                                me?.voucher?.redeemed_at ? (
                                    <Trans>Redeemed</Trans>
                                ) : (
                                    <Trans>Ready to redeem</Trans>
                                )
                            ) : (
                                <Trans>Draw pending</Trans>
                            )}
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
