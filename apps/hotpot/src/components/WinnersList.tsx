'use client';

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { SourceInURL } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import NextImage from 'next/image.js';
import { memo, useMemo, useState } from 'react';

import { useHotpotData } from '#/contexts/HotpotDataContext.js';
import type { HotpotWinner } from '#/lib/api.js';
import { getRoundSchedule, ROUND_SCHEDULE } from '#/lib/rounds.js';

// TS7's NodeNext resolution reads the default export as the whole module namespace here
// (see apps/web/src/esm/Image.ts, which hits the same thing).
const Image = NextImage as unknown as typeof NextImage.default;

const AVATAR_STYLES = [
    { emoji: '🥑', bg: 'bg-brand-red' },
    { emoji: '🦀', bg: 'bg-brand-yellow' },
    { emoji: '⚡', bg: 'bg-brand-purple' },
    { emoji: '🍢', bg: 'bg-brand-orange' },
    { emoji: '🦉', bg: 'bg-brand-lime' },
    { emoji: '🍡', bg: 'bg-brand-red' },
    { emoji: '🍥', bg: 'bg-brand-yellow' },
    { emoji: '🦑', bg: 'bg-brand-orange' },
    { emoji: '🍜', bg: 'bg-brand-lime' },
    { emoji: '🌶️', bg: 'bg-brand-purple' },
] as const;

function winnerHandle(winner: HotpotWinner) {
    const displayName = winner.display_name?.trim();
    if (displayName) return displayName;
    const handle = winner.handle?.trim();
    if (handle) return handle;
    return `#${winner.account_id}`;
}

/** `account_id` is not the profile path id. The handle is their X handle. */
function winnerProfileUrl(winner: HotpotWinner) {
    const handle = winner.handle?.trim().replace(/^@/, '');
    if (!handle) return null;
    return `${SITE_URL_OFFICIAL}/profile/${SourceInURL.X}/${encodeURIComponent(handle)}`;
}

function WinnerRow({ winner, index }: { winner: HotpotWinner; index: number }) {
    const style = AVATAR_STYLES[index % AVATAR_STYLES.length];
    const [avatarFailed, setAvatarFailed] = useState(false);
    const avatar = avatarFailed ? null : winner.avatar?.trim();
    const profileUrl = winnerProfileUrl(winner);
    const row = (
        <>
            <div className="flex items-center gap-2">
                {avatar ? (
                    // The avatar host is not in next/image's remote patterns, so skip the optimizer.
                    <Image
                        alt=""
                        className="h-5 w-5 flex-none rounded object-cover"
                        height={20}
                        onError={() => setAvatarFailed(true)}
                        src={avatar}
                        unoptimized
                        width={20}
                    />
                ) : (
                    <span
                        className={`${style.bg} flex h-5 w-5 items-center justify-center rounded text-[10px] text-white`}
                    >
                        {style.emoji}
                    </span>
                )}
                <span className="max-w-[140px] truncate">{winnerHandle(winner)}</span>
            </div>
            <span className="text-brand-deepred">
                {winner.currency === 'SGD' ? (
                    <Trans>SG${winner.prize_amount} winner</Trans>
                ) : (
                    <Trans>
                        {winner.currency} {winner.prize_amount} winner
                    </Trans>
                )}
            </span>
        </>
    );
    const rowClassName =
        'bg-brand-parchment comic-border-thick flex items-center justify-between rounded-[10px] p-[9px] font-mono text-[10px] font-bold sm:rounded-xl sm:p-2 sm:text-xs';
    if (!profileUrl) return <div className={rowClassName}>{row}</div>;
    return (
        <a
            className={classNames(rowClassName, 'transition hover:brightness-105')}
            href={profileUrl}
            rel="noopener noreferrer"
            target="_blank"
        >
            {row}
        </a>
    );
}

function formatRoundDate(iso: string | undefined) {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${month}.${day}`;
}

export const WinnersList = memo(function WinnersList() {
    const { winners } = useHotpotData();

    const rounds = useMemo(() => {
        const byRound = new Map<number, HotpotWinner[]>();
        for (const winner of winners) {
            const list = byRound.get(winner.round_no) ?? [];
            list.push(winner);
            byRound.set(winner.round_no, list);
        }

        const maxRound = Math.max(ROUND_SCHEDULE.length, ...byRound.keys(), 0);
        return Array.from({ length: maxRound }, (_, index) => {
            const roundNo = index + 1;
            const list = byRound.get(roundNo) ?? [];
            const schedule = getRoundSchedule(roundNo);
            return {
                roundNo,
                winners: list,
                announcedAt: list[0]?.created_at,
                unlockLabel: schedule.unlockLabel,
                voucherCount: schedule.voucherCount,
            };
        });
    }, [winners]);

    return (
        <section className="space-y-6 sm:space-y-10" data-purpose="winners-list">
            <div className="space-y-3 text-center sm:space-y-2">
                <h2 className="font-rise text-brand-cream comic-stroke text-5xl leading-[60px] sm:text-[70px] sm:leading-[70px]">
                    ROUND WINNERS
                </h2>
                <p className="font-fredoka text-brand-cream mx-auto max-w-[254px] text-base leading-6 font-medium sm:max-w-none">
                    <Trans>The event runs across 3 orderly rounds, so every participant gets a chance at hotpot</Trans>
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {rounds.map((round) => {
                    const dateLabel = formatRoundDate(round.announcedAt);
                    const phaseLabel = dateLabel
                        ? `PHASE ${String(round.roundNo).padStart(2, '0')} (${dateLabel})`
                        : `PHASE ${String(round.roundNo).padStart(2, '0')}`;

                    if (round.winners.length === 0) {
                        return (
                            <div
                                className="bg-brand-cream/90 comic-border-thick shadow-comic mx-auto flex min-h-[389px] w-full max-w-[328px] flex-col space-y-3 rounded-[20px] p-[22px] sm:min-h-0 sm:max-w-none sm:space-y-4 sm:rounded-3xl sm:p-6"
                                key={round.roundNo}
                            >
                                <div className="border-brand-border border-b-2 pb-3">
                                    <span className="font-mono text-xs font-bold text-gray-500">{phaseLabel}</span>
                                    <h3 className="font-chango text-base text-gray-700">
                                        <Trans>Locked</Trans>
                                    </h3>
                                </div>
                                <div className="bg-brand-parchment/60 comic-border-thick flex flex-1 flex-col items-center justify-center space-y-2 rounded-2xl border-dashed p-8 text-center">
                                    <div className="text-4xl">🍲</div>
                                    <div className="font-fredoka text-brand-deepred text-sm font-semibold">
                                        <Trans>Unlocks on {round.unlockLabel}</Trans>
                                    </div>
                                    <div className="font-mono text-[11px] font-bold text-gray-500">
                                        <Trans>{round.voucherCount} vouchers to share</Trans>
                                    </div>
                                </div>
                            </div>
                        );
                    }

                    return (
                        <div
                            className="bg-brand-cream comic-border-thick shadow-comic mx-auto w-full max-w-[328px] rounded-[20px] p-[22px] sm:max-w-none sm:rounded-3xl sm:p-6"
                            key={round.roundNo}
                        >
                            <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                                <div>
                                    <span className="font-mono text-xs font-bold text-gray-500">{phaseLabel}</span>
                                    <h3 className="font-chango text-brand-border text-base">
                                        <Trans>Announced</Trans>
                                    </h3>
                                </div>
                                <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-green-100 text-xs font-bold text-green-700">
                                    ✓
                                </span>
                            </div>
                            <div className="no-scrollbar mt-4 max-h-[254px] space-y-2 overflow-y-auto pr-1 sm:max-h-[310px] sm:space-y-2.5">
                                {round.winners.map((winner, index) => (
                                    <WinnerRow
                                        index={index}
                                        key={`${winner.account_id}-${winner.created_at}`}
                                        winner={winner}
                                    />
                                ))}
                            </div>
                            <div className="mt-4 text-center font-mono text-[11px] font-semibold text-gray-500">
                                <Trans>{round.winners.length} vouchers issued</Trans>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
});
