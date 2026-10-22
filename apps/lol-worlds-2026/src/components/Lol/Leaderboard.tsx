'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, useState } from 'react';
import { toast } from 'sonner';

import { LolAvatar } from '#/components/Lol/Avatar.js';
import { Pagination } from '#/components/Lol/Pagination.js';
import { SectionHeader } from '#/components/Lol/SectionHeader.js';
import { formatAmount, formatSignedUsd } from '#/helpers/formatAmount.js';
import { openLolCategory } from '#/helpers/openLolCategory.js';
import { openPolymarketProfileDetail } from '#/helpers/openPolymarketEvent.js';
import { shortenAddress } from '#/helpers/shortenAddress.js';
import { trendlinePath } from '#/helpers/trendline.js';
import { useAccountProfile } from '#/hooks/useAccountProfile.js';
import { useContestProfile } from '#/hooks/useContestProfile.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useLeaderboardPage } from '#/hooks/useLeaderboard.js';
import { useLeaderboardProfiles } from '#/hooks/useLeaderboardProfiles.js';
import { captureClimbClick, captureProfileClick } from '#/providers/telemetry/captureLolEvent.js';
import type { LeaderboardEntry } from '#/services/points/types.js';

interface RowTheme {
    rank: string;
    name: string;
    address: string;
    points: string;
    winRate: string;
    spark: string;
    tileBg: string;
    tileLetter: string;
}

/**
 * Per-tier palette from the Figma leaderboard: #1 cyan, #2 purple, #3
 * periwinkle, #4+ gray — with lighter tints on the win-rate sub-line. The
 * signed-in row keeps its own cyan-on-blue theme.
 */
function rowTheme(rank: number | null, isMe: boolean): RowTheme {
    if (isMe) {
        return {
            rank: '#00dbe9',
            name: '#00dbe9',
            address: '#bbc3ff',
            points: '#00dbe9',
            winRate: '#7df4ff',
            spark: '#00dbe9',
            tileBg: '#bbc3ff',
            tileLetter: '#001c95',
        };
    }
    if (rank === 1) {
        return {
            rank: '#00dbe9',
            name: '#dee1fa',
            address: '#00dbe9',
            points: '#00dbe9',
            winRate: '#7df4ff',
            spark: '#00dbe9',
            tileBg: '#2547ff',
            tileLetter: '#d9dcff',
        };
    }
    if (rank === 2) {
        return {
            rank: '#e4b5ff',
            name: '#dee1fa',
            address: '#e4b5ff',
            points: '#e4b5ff',
            winRate: '#f4d9ff',
            spark: '#e4b5ff',
            tileBg: '#25293b',
            tileLetter: '#dee1fa',
        };
    }
    if (rank === 3) {
        return {
            rank: '#bbc3ff',
            name: '#dee1fa',
            address: '#bbc3ff',
            points: '#bbc3ff',
            winRate: '#dfe0ff',
            spark: '#bbc3ff',
            tileBg: '#25293b',
            tileLetter: '#dee1fa',
        };
    }
    return {
        rank: '#c4c5da',
        name: '#dee1fa',
        address: '#c4c5da',
        points: '#dee1fa',
        winRate: '#c4c5da',
        spark: '#8e8fa3',
        tileBg: '#25293b',
        tileLetter: '#dee1fa',
    };
}

function rankMedal(rank: number | null): string {
    if (rank === 1) return ' 🥇';
    if (rank === 2) return ' 🥈';
    if (rank === 3) return ' 🥉';
    return '';
}

/** Decorative 80×24 trend line (see helpers/trendline.ts). */
const TrendSparkline = memo(function TrendSparkline({
    seed,
    ascending,
    color,
}: {
    seed: number;
    ascending: boolean;
    color: string;
}) {
    return (
        <svg width={80} height={24} viewBox="0 0 80 24" aria-hidden className="shrink-0">
            <path
                d={trendlinePath(seed, ascending)}
                fill="none"
                stroke={color}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
});

/** Letter-tile fallback: profile initial, else the address's first hex digit. */
function avatarFallback(entry: LeaderboardEntry): string {
    const letter = entry.displayName?.replace(/[^\p{L}\p{N}]/gu, '').charAt(0) || entry.depositAddress.slice(2, 3);
    return (letter || '0').toUpperCase();
}

interface LeaderboardRowProps {
    entry: LeaderboardEntry;
}

const LeaderboardRow = memo(function LeaderboardRow({ entry }: LeaderboardRowProps) {
    const t = useTranslations('lol.leaderboard');

    const handleOpenProfile = async () => {
        // Eliminated entries carry no deposit address — nothing to open.
        if (!entry.depositAddress) return;

        await captureProfileClick(entry.depositAddress);

        try {
            await openPolymarketProfileDetail(entry.depositAddress);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleClimb = async () => {
        await captureClimbClick('leaderboard');

        try {
            await openLolCategory();
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const theme = rowTheme(entry.rank ?? 0, !!entry.isMe);
    // The pinned self row is the only unranked isMe entry (eliminated entries
    // drop out of the ranking) — climbing is over, so it acts like any other row.
    const canClimb = entry.isMe && entry.rank !== null;

    return (
        <div
            className={cn(
                'flex w-full items-center',
                entry.isMe ? 'bg-[rgba(37,71,255,0.2)]' : 'odd:bg-[rgba(23,27,44,0.4)]',
            )}
        >
            {/* Rank */}
            <div className="flex w-[88px] shrink-0 items-center gap-1 px-4 pt-[13.5px] pb-[16.5px] sm:w-[120px]">
                {entry.rank !== null ? (
                    <>
                        <span
                            className="font-anton text-[22px] leading-[26px] tracking-[1.1px]"
                            style={{ color: theme.rank }}
                        >
                            {String(entry.rank).padStart(2, '0')}
                        </span>
                        <span aria-hidden>{rankMedal(entry.rank)}</span>
                    </>
                ) : null}
                {entry.isMe ? (
                    <span className="font-space-grotesk rounded-[2px] bg-[#006d74] px-[6px] py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#5df2ff] uppercase">
                        {t('youTag')}
                    </span>
                ) : null}
            </div>

            {/* Participant — the Polymarket trading address, enriched with the owner's social identity when known */}
            <button
                type="button"
                onClick={handleOpenProfile}
                className="flex min-w-0 flex-1 items-center gap-2 pt-[13.5px] pb-[16.5px] pl-2 text-left sm:w-[320px] sm:pl-4"
                aria-label={t('openProfile')}
            >
                <LolAvatar
                    url={entry.avatar ?? null}
                    fallback={avatarFallback(entry)}
                    size={36}
                    tileBackground={theme.tileBg}
                    letterColor={theme.tileLetter}
                />
                <span className="flex min-w-0 flex-col">
                    {entry.displayName ? (
                        <span
                            className="font-space-grotesk truncate text-[14px] leading-[20px] font-bold tracking-[0.32px] sm:text-[16px] sm:leading-[22px]"
                            style={{ color: theme.name }}
                        >
                            {entry.displayName}
                        </span>
                    ) : null}
                    {entry.depositAddress ? (
                        <span
                            className="font-space-grotesk truncate text-[10px] leading-[14px] font-bold tracking-[1.4px] uppercase"
                            style={{ color: theme.address }}
                        >
                            {shortenAddress(entry.depositAddress)}
                        </span>
                    ) : null}
                </span>
            </button>

            {/* Points */}
            <div className="flex w-[92px] shrink-0 flex-col items-end pt-[13.5px] pr-2 pb-[16.5px] pl-4 text-right sm:w-[212px] sm:pl-8">
                <span
                    className="font-space-grotesk text-[16px] leading-6 font-bold tracking-[0.18px] sm:text-[18px]"
                    style={{ color: theme.points }}
                >
                    {formatAmount(entry.currentPoints, 0)}
                </span>
                <span
                    className="font-space-grotesk text-[10px] leading-3 tracking-[1.4px]"
                    style={{ color: theme.winRate }}
                >
                    {formatAmount(entry.winningPercent, 1)}% {t('winRateSuffix')}
                </span>
            </div>

            {/* PnL */}
            <div className="hidden w-[241px] shrink-0 flex-col items-end pt-[13.5px] pb-[16.5px] pl-8 text-right sm:flex">
                <span className="font-space-grotesk text-[14px] leading-[22px] font-semibold text-[#dee1fa]">
                    {formatSignedUsd(entry.pnlUsd, 2)}
                </span>
                <span className="font-space-grotesk text-[12px] leading-[18px] text-[#c4c5da]">
                    {entry.pnlPercent >= 0 ? '+' : ''}
                    {formatAmount(entry.pnlPercent, 1)}%
                </span>
            </div>

            {/* Trend */}
            <div className="hidden w-[156px] shrink-0 justify-center py-4 sm:flex">
                <TrendSparkline seed={entry.entryId} ascending={entry.pnlPercent >= 0} color={theme.spark} />
            </div>

            {/* Action */}
            <div className="flex w-[144px] shrink-0 justify-end px-3 py-4 sm:w-[160px] sm:px-4">
                <button
                    type="button"
                    onClick={canClimb ? handleClimb : handleOpenProfile}
                    className={cn(
                        'font-space-grotesk shrink-0 rounded-[2px] px-[8px] py-[4px] text-[10px] tracking-[1.4px] whitespace-nowrap uppercase',
                        canClimb
                            ? 'bg-[#2547ff] font-bold text-[#d9dcff] transition-transform hover:scale-[1.03] active:scale-[0.97]'
                            : 'bg-[#25293b] font-medium text-[#dee1fa] transition-colors hover:bg-[#303447]',
                    )}
                >
                    {canClimb ? t('keepClimbing') : t('viewPosition')}
                </button>
            </div>
        </div>
    );
});

export const Leaderboard = memo(function Leaderboard() {
    const t = useTranslations('lol.leaderboard');
    const [page, setPage] = useState(1);
    const { items: pageItems, totalCount, totalPages, isLoading } = useLeaderboardPage(page);
    const enriched = useLeaderboardProfiles(pageItems);
    const { profile } = useContestProfile();
    const accountProfile = useAccountProfile();
    const { polymarketAddress } = useGlobalData();

    // Eliminated entries drop out of the active ranking, so pin the signed-in
    // one as the last row on every page (design: YOU pill + Keep Climbing).
    // Gate on the status, not a null rank: an active user is unranked until
    // `self` resolves and would otherwise appear twice.
    const selfEntry: LeaderboardEntry | null =
        profile?.joined && profile.status === 'eliminated' && profile.entryId !== null
            ? {
                  entryId: profile.entryId,
                  rank: null,
                  depositAddress: profile.depositAddress || polymarketAddress || '',
                  currentPoints: profile.currentPoints,
                  winningPercent: profile.winningPercent,
                  pnl: profile.pnl,
                  pnlUsd: profile.pnlUsd,
                  pnlPercent: profile.pnlPercent,
                  isMe: true,
                  displayName: accountProfile.data?.nickname ?? null,
                  avatar: accountProfile.data?.avatar.url || null,
              }
            : null;
    // The list and `/me` refetch independently — a just-eliminated entry can
    // still sit in the cached list for a moment.
    const rows =
        enriched && selfEntry && !enriched.some((item) => item.entryId === selfEntry.entryId)
            ? [...enriched, selfEntry]
            : enriched;

    return (
        <section className="flex w-full flex-col gap-4">
            <SectionHeader
                title={t('title')}
                stackOnMobile
                right={
                    <span className="font-space-grotesk flex items-center gap-[4px] text-[10px] font-medium tracking-[1.4px] text-[#c4c5da]">
                        <span className="lol-live-dot size-[8px] shrink-0 rounded-[12px] bg-[#00dbe9]" />
                        {t('autoRefresh')}
                    </span>
                }
            />

            <div className="w-full overflow-hidden rounded-[8px] bg-[#1b1f30] shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)]">
                <div className="lol-scroll-x overflow-x-auto">
                    {/* Header cells mirror the row cells' responsive widths and paddings;
                        the sm floor keeps the flex-1 participant column from collapsing. */}
                    <div className="min-w-[560px] sm:min-w-[1080px]">
                        {/* Header row */}
                        <div className="flex items-center bg-[#171b2c]">
                            <span className="font-space-grotesk w-[88px] shrink-0 px-4 py-2 text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase sm:w-[120px]">
                                {t('colRank')}
                            </span>
                            <span className="font-space-grotesk min-w-0 flex-1 py-2 pl-2 text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase sm:pl-4">
                                {t('colParticipant')}
                            </span>
                            <span className="font-space-grotesk w-[92px] shrink-0 py-2 pr-2 pl-4 text-right text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase sm:w-[212px] sm:pl-8">
                                {t('colPoints')}
                            </span>
                            <span className="font-space-grotesk hidden w-[241px] shrink-0 py-2 pl-8 text-right text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase sm:block">
                                {t('colPnl')}
                            </span>
                            <span className="font-space-grotesk hidden w-[156px] shrink-0 py-2 text-center text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase sm:block">
                                {t('colTrend')}
                            </span>
                            <span className="w-[144px] shrink-0 px-3 sm:w-[160px] sm:px-4" />
                        </div>

                        {/* Body */}
                        {isLoading && !rows ? (
                            <div className="flex flex-col">
                                {Array.from({ length: 5 }, (_, i) => (
                                    <div
                                        key={i}
                                        className={cn(
                                            'h-[58px] animate-pulse',
                                            i % 2 === 0 ? 'bg-[rgba(23,27,44,0.4)]' : undefined,
                                        )}
                                    />
                                ))}
                            </div>
                        ) : rows?.length ? (
                            <div className="flex flex-col">
                                {rows.map((entry) => (
                                    <LeaderboardRow key={entry.entryId} entry={entry} />
                                ))}
                            </div>
                        ) : (
                            <div className="px-6 py-12 text-center text-[13px] text-[#8b8fa8]">{t('empty')}</div>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#8b8fa8]">
                    {t('totalPlayers', { count: formatAmount(totalCount, 0) })}
                </span>
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </div>
        </section>
    );
});
