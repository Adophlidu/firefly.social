'use client';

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
import { useLeaderboardPage } from '#/hooks/useLeaderboard.js';
import { useLeaderboardProfiles } from '#/hooks/useLeaderboardProfiles.js';
import { useLogin, useLoginState } from '#/hooks/useLogin.js';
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
function rowTheme(rank: number, isMe: boolean): RowTheme {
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

function rankMedal(rank: number): string {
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
        await captureProfileClick(entry.depositAddress);

        try {
            await openPolymarketProfileDetail(entry.depositAddress);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleClimb = async () => {
        await captureClimbClick('leaderboard');
        await openLolCategory();
    };

    const theme = rowTheme(entry.rank, !!entry.isMe);

    return (
        <div
            className={`flex w-full items-center ${
                entry.isMe ? 'bg-[rgba(37,71,255,0.2)]' : 'odd:bg-[rgba(23,27,44,0.4)]'
            }`}
        >
            {/* Rank */}
            <div className="flex w-[88px] shrink-0 items-center gap-1 px-4 pt-[13.5px] pb-[16.5px] sm:w-[120px]">
                <span className="font-anton text-[22px] leading-[26px] tracking-[1.1px]" style={{ color: theme.rank }}>
                    {String(entry.rank).padStart(2, '0')}
                </span>
                <span aria-hidden>{rankMedal(entry.rank)}</span>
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
                    <span
                        className="font-space-grotesk truncate text-[10px] leading-[14px] font-bold tracking-[1.4px] uppercase"
                        style={{ color: theme.address }}
                    >
                        {shortenAddress(entry.depositAddress)}
                    </span>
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
            <div className="flex w-[104px] shrink-0 justify-end px-4 py-4 sm:w-[134px]">
                <button
                    type="button"
                    onClick={entry.isMe ? handleClimb : handleOpenProfile}
                    className={`font-space-grotesk rounded-[2px] px-[8px] py-[4px] text-[10px] tracking-[1.4px] uppercase ${
                        entry.isMe
                            ? 'bg-[#2547ff] font-bold text-[#d9dcff] transition-transform hover:scale-[1.03] active:scale-[0.97]'
                            : 'bg-[#25293b] font-medium text-[#dee1fa] transition-colors hover:bg-[#303447]'
                    }`}
                >
                    {entry.isMe ? t('keepClimbing') : t('viewPosition')}
                </button>
            </div>
        </div>
    );
});

export const Leaderboard = memo(function Leaderboard() {
    const t = useTranslations('lol.leaderboard');
    const tCta = useTranslations('lol.cta');
    const [page, setPage] = useState(1);
    const loginState = useLoginState();
    const [, triggerLogin] = useLogin();
    const isLoggedIn = !!loginState.data;
    const { items: pageItems, totalCount, totalPages, isLoading } = useLeaderboardPage(page);
    const items = useLeaderboardProfiles(pageItems);

    return (
        <section className="flex w-full flex-col gap-4">
            <SectionHeader
                title={t('title')}
                right={
                    <span className="font-space-grotesk flex items-center gap-[4px] text-[10px] font-medium tracking-[1.4px] text-[#c4c5da]">
                        <span className="lol-live-dot size-[8px] shrink-0 rounded-[12px] bg-[#00dbe9]" />
                        {t('autoRefresh')}
                    </span>
                }
            />

            {/* The live leaderboard requires a Firefly session (JWT-gated API). */}
            {!isLoggedIn ? (
                <button
                    type="button"
                    onClick={() => void triggerLogin()}
                    className="flex flex-col items-start gap-2 rounded-[8px] bg-[#1b1f30] p-6 text-left transition-colors hover:bg-[#20243a]"
                >
                    <span className="font-space-grotesk text-[13px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                        {t('loginTitle')}
                    </span>
                    <span className="text-[15px] leading-6 text-[#dee1fa]">{t('loginCopy')}</span>
                    <span className="mt-1 rounded-[2px] bg-[#2547ff] px-4 py-[6px] text-[12px] font-medium tracking-[0.65px] text-[#d9dcff] uppercase">
                        {tCta('login')}
                    </span>
                </button>
            ) : null}

            {isLoggedIn ? (
                <div className="w-full overflow-hidden rounded-[8px] bg-[#1b1f30] shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)]">
                    <div className="lol-scroll-x overflow-x-auto">
                        <div className="min-w-[760px]">
                            {/* Header row */}
                            <div className="flex items-center bg-[#171b2c]">
                                <span className="font-space-grotesk w-[120px] px-4 py-2 text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase">
                                    {t('colRank')}
                                </span>
                                <span className="font-space-grotesk w-[320px] px-4 py-2 text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase">
                                    {t('colParticipant')}
                                </span>
                                <span className="font-space-grotesk w-[212px] px-8 py-2 text-right text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase">
                                    {t('colPoints')}
                                </span>
                                <span className="font-space-grotesk w-[241px] px-8 py-2 text-right text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase">
                                    {t('colPnl')}
                                </span>
                                <span className="font-space-grotesk w-[156px] py-2 text-center text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase">
                                    {t('colTrend')}
                                </span>
                                <span className="w-[134px]" />
                            </div>

                            {/* Body */}
                            {isLoading && !items ? (
                                <div className="flex flex-col">
                                    {Array.from({ length: 5 }, (_, i) => (
                                        <div
                                            key={i}
                                            className={`h-[58px] animate-pulse ${
                                                i % 2 === 0 ? 'bg-[rgba(23,27,44,0.4)]' : ''
                                            }`}
                                        />
                                    ))}
                                </div>
                            ) : items?.length ? (
                                <div className="flex flex-col">
                                    {items.map((entry) => (
                                        <LeaderboardRow key={`${entry.rank}-${entry.depositAddress}`} entry={entry} />
                                    ))}
                                </div>
                            ) : (
                                <div className="px-6 py-12 text-center text-[13px] text-[#8b8fa8]">{t('empty')}</div>
                            )}
                        </div>
                    </div>
                </div>
            ) : null}

            {isLoggedIn ? (
                <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#8b8fa8]">
                        {t('totalPlayers', { count: formatAmount(totalCount, 0) })}
                    </span>
                    <Pagination page={page} totalPages={totalPages} onChange={setPage} />
                </div>
            ) : null}
        </section>
    );
});
