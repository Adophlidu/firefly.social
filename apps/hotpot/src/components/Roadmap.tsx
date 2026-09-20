'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useHotpotData } from '#/contexts/HotpotDataContext.js';
import type { MeStatus } from '#/lib/api.js';

function activeStep(status: MeStatus | null | undefined, activityEnded: boolean): 1 | 2 | 3 | 4 | null {
    // After the activity ends, only Step 4 stays highlighted for winners.
    if (activityEnded && status !== 'won') return null;

    switch (status) {
        case 'registered':
            return 2;
        case 'eligible':
            return 3;
        case 'won':
            return 4;
        case 'ended':
            return null;
        case 'not_registered':
        default:
            return activityEnded ? null : 1;
    }
}

export const Roadmap = memo(function Roadmap() {
    const { me, activity, actionPending, register, requireLogin, isLoggedIn, isActivityEnded, setVoucherDialogOpen } =
        useHotpotData();
    const status = me?.status;
    const current = activeStep(status, isActivityEnded);
    const claimed = me?.claimed_task_count ?? 0;
    const total = me?.total_task_count ?? 3;
    const allQuestsDone = claimed >= total && total > 0;
    const prizeAmount = activity?.default_prize_amount ?? 50;
    const registered =
        Boolean(me?.registered) ||
        (status !== undefined && status !== null && status !== 'not_registered' && status !== 'ended');
    const doneBadgeClass =
        'rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-mono text-xs font-bold text-green-700';
    const pendingBadgeClass =
        'text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold';

    const onRegister = () => {
        if (!requireLogin()) return;
        void register();
    };

    const step4Redeemed = status === 'won' && Boolean(me?.voucher?.redeemed_at);
    const step4Badge = (() => {
        if (status === 'won') {
            if (me?.voucher?.redeemed_at) return <Trans>Redeemed ✓</Trans>;
            return <Trans>Ready to redeem</Trans>;
        }
        if (isActivityEnded || status === 'ended') return <Trans>Did not win</Trans>;
        return <Trans>Draw pending</Trans>;
    })();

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
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 1
                            ? 'bg-brand-yellow shadow-comic-lg relative border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic',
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
                            <span className={doneBadgeClass}>
                                <Trans>Registered ✓</Trans>
                            </span>
                        ) : isActivityEnded ? (
                            <span className={pendingBadgeClass}>
                                <Trans>Ended</Trans>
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
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 2
                            ? 'bg-brand-yellow shadow-comic-lg relative border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic',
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
                        <span className={allQuestsDone ? doneBadgeClass : pendingBadgeClass}>
                            {allQuestsDone ? (
                                <Trans>Completed ✓</Trans>
                            ) : registered && !isActivityEnded ? (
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
                            Share the giveaway on social platforms, follow the official accounts, and repost the X
                            giveaway post.
                        </Trans>
                    </p>
                </div>

                {/* Step 3 */}
                <div
                    className={classNames(
                        'comic-border-thick mx-auto flex w-[264px] flex-col gap-2.5 rounded-[13px] p-5 sm:w-full sm:gap-3 sm:rounded-2xl',
                        current === 3
                            ? 'bg-brand-yellow shadow-comic-lg relative border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic',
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
                        <span
                            className={classNames(
                                status === 'won' ? doneBadgeClass : pendingBadgeClass,
                                'whitespace-nowrap',
                            )}
                        >
                            {status === 'won' ? (
                                <Trans>Drawn ✓</Trans>
                            ) : status === 'eligible' ? (
                                <Trans>In the draw pool</Trans>
                            ) : isActivityEnded || status === 'ended' ? (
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
                            ? 'bg-brand-yellow shadow-comic-lg relative border-4 md:-translate-y-2'
                            : 'bg-brand-cream shadow-comic',
                    )}
                >
                    {current === 4 && status === 'won' ? (
                        <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                            <Trans>READY</Trans>
                        </div>
                    ) : null}
                    <div className="flex items-center justify-between gap-2">
                        <span
                            className={classNames(
                                'rounded px-2 py-0.5 font-mono text-xs font-bold text-white',
                                current === 4 && status === 'won' ? 'bg-brand-deepred' : 'bg-brand-border',
                            )}
                        >
                            STEP 04
                        </span>
                        <span
                            className={classNames(
                                step4Redeemed ? doneBadgeClass : pendingBadgeClass,
                                'whitespace-nowrap',
                            )}
                        >
                            {step4Badge}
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
                    {status === 'won' && me?.voucher && !me.voucher.redeemed_at ? (
                        <button
                            className="bg-brand-red font-bungee comic-border-thick shadow-comic-sm mt-1 rounded-xl px-3 py-2 text-[10px] text-white hover:brightness-105"
                            onClick={() => setVoucherDialogOpen(true)}
                            type="button"
                        >
                            <Trans>Redeem now →</Trans>
                        </button>
                    ) : null}
                </div>
            </div>
        </section>
    );
});
