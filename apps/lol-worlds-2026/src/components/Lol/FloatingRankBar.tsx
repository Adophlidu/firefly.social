'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { formatAmount, formatSignedUsd } from '#/helpers/formatAmount.js';
import { openLolCategory } from '#/helpers/openLolCategory.js';
import { useContestProfile } from '#/hooks/useContestProfile.js';
import { captureClimbClick } from '#/providers/telemetry/captureLolEvent.js';

/**
 * Sticky bottom bar with the signed-in participant's own rank — the "YOU"
 * strip from the design, pinned while scrolling the leaderboard.
 */
export const FloatingRankBar = memo(function FloatingRankBar() {
    const t = useTranslations('lol.rankBar');
    const { profile } = useContestProfile();

    if (!profile?.joined) return null;

    const eliminated = profile.status === 'eliminated';

    const handleClimb = async () => {
        await captureClimbClick('floating_bar');
        await openLolCategory();
    };

    return (
        <div className="sticky bottom-0 z-40 w-full">
            <div className="mx-auto flex w-full max-w-[1184px] items-center justify-between gap-3 border-t border-[rgba(37,71,255,0.5)] bg-[rgba(14,18,36,0.92)] px-4 py-3 backdrop-blur-md sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="font-anton text-[22px] leading-[26px] tracking-[1.1px] text-[#00dbe9]">
                        {profile.rank ? `#${profile.rank}` : '-'}
                    </span>
                    <span className="font-space-grotesk rounded-[2px] bg-[#006d74] px-[6px] py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#5df2ff] uppercase">
                        {t('youTag')}
                    </span>
                    <span className="hidden min-w-0 flex-col sm:flex">
                        <span className="font-space-grotesk truncate text-[13px] leading-[18px] tracking-[0.32px] text-[#dee1fa]">
                            {t('pointsLabel', { points: formatAmount(profile.currentPoints, 0) })}
                        </span>
                        <span className="text-[11px] leading-4 text-[#8b8fa8]">
                            {formatSignedUsd(profile.pnlUsd, 2)} · {profile.pnlPercent >= 0 ? '+' : ''}
                            {formatAmount(profile.pnlPercent, 1)}%
                        </span>
                    </span>
                </div>

                {eliminated ? (
                    <span className="font-space-grotesk rounded-[2px] bg-[#93000a] px-3 py-[6px] text-[10px] font-bold tracking-[1.4px] text-[#ffdad6] uppercase">
                        {t('eliminated')}
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={handleClimb}
                        className="font-space-grotesk flex shrink-0 items-center gap-2 rounded-[2px] bg-[#00dbe9] px-4 py-[6px] text-[12px] font-bold tracking-[1.1px] text-[#090d1e] uppercase transition-transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {t('keepClimbing')}
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
                            <path
                                d="M1 5h8M5.5 1.5L9 5l-3.5 3.5"
                                stroke="#090d1e"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
});
