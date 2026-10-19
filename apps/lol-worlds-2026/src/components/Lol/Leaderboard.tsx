'use client';

import { useTranslations } from 'next-intl';
import { memo, useState } from 'react';
import { toast } from 'sonner';

import { LolAvatar } from '#/components/Lol/Avatar.js';
import { Pagination } from '#/components/Lol/Pagination.js';
import { SectionHeader } from '#/components/Lol/SectionHeader.js';
import { Sparkline } from '#/components/Lol/Sparkline.js';
import { TruncatedNickname } from '#/components/Lol/TruncatedNickname.js';
import { formatAmount, formatSignedUsd } from '#/helpers/formatAmount.js';
import { openLolCategory } from '#/helpers/openLolCategory.js';
import { openPolymarketProfileDetail } from '#/helpers/openPolymarketEvent.js';
import { shortenAddress } from '#/helpers/shortenAddress.js';
import { useLeaderboardPage } from '#/hooks/useLeaderboard.js';
import { captureClimbClick, captureProfileClick } from '#/providers/telemetry/captureLolEvent.js';
import type { LeaderboardEntry } from '#/services/points/types.js';

/** Rank-cell accent per placement (gold / silver / bronze / me / default). */
function rankStyle(entry: LeaderboardEntry): {
    rankColor: string;
    addrColor: string;
    pointsColor: string;
} {
    if (entry.isMe) {
        return { rankColor: '#00dbe9', addrColor: '#bbc3ff', pointsColor: '#00dbe9' };
    }

    switch (entry.rank) {
        case 1:
            return { rankColor: '#00dbe9', addrColor: '#00dbe9', pointsColor: '#00dbe9' };
        case 2:
            return { rankColor: '#e4b5ff', addrColor: '#e4b5ff', pointsColor: '#e4b5ff' };
        case 3:
            return { rankColor: '#bbc3ff', addrColor: '#bbc3ff', pointsColor: '#bbc3ff' };
        default:
            return { rankColor: '#c4c5da', addrColor: '#c4c5da', pointsColor: '#dee1fa' };
    }
}

function rankMedal(rank: number): string {
    if (rank === 1) return ' 🥇';
    if (rank === 2) return ' 🥈';
    if (rank === 3) return ' 🥉';
    return '';
}

interface LeaderboardRowProps {
    entry: LeaderboardEntry;
}

const LeaderboardRow = memo(function LeaderboardRow({ entry }: LeaderboardRowProps) {
    const t = useTranslations('lol.leaderboard');
    const style = rankStyle(entry);
    const eliminated = entry.isEliminated || entry.rank <= 0;

    const handleOpenProfile = async () => {
        await captureProfileClick(entry.proxyAddress);

        try {
            await openPolymarketProfileDetail(entry.proxyAddress);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleClimb = async () => {
        await captureClimbClick('leaderboard');
        await openLolCategory();
    };

    return (
        <div
            className={`flex w-full items-center ${
                entry.isMe ? 'bg-[rgba(37,71,255,0.2)]' : 'odd:bg-[rgba(23,27,44,0.4)]'
            }`}
        >
            {/* Rank */}
            <div className="flex w-[88px] shrink-0 items-center gap-1 px-4 py-3 sm:w-[120px]">
                <span
                    className="font-anton text-[22px] leading-[26px] tracking-[1.1px]"
                    style={{ color: style.rankColor }}
                >
                    {eliminated ? '-' : String(entry.rank).padStart(2, '0')}
                </span>
                {!eliminated && <span aria-hidden>{rankMedal(entry.rank)}</span>}
                {entry.isMe ? (
                    <span className="font-space-grotesk rounded-[2px] bg-[#006d74] px-[6px] py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#5df2ff] uppercase">
                        {t('youTag')}
                    </span>
                ) : null}
                {eliminated && !entry.isMe ? (
                    <span className="font-space-grotesk rounded-[2px] bg-[#93000a] px-1 py-[2px] text-[9px] font-bold tracking-[1.4px] text-[#ffdad6] uppercase">
                        {t('eliminatedTag')}
                    </span>
                ) : null}
            </div>

            {/* Participant */}
            <button
                type="button"
                onClick={handleOpenProfile}
                className="flex min-w-0 flex-1 items-center gap-2 py-3 pl-2 text-left sm:w-[320px] sm:pl-4"
                aria-label={t('openProfile')}
            >
                <LolAvatar
                    url={entry.avatarUrl || null}
                    fallback={entry.nickname.charAt(0).toUpperCase()}
                    size={36}
                    className={entry.isMe ? '!bg-[#bbc3ff]' : undefined}
                />
                <span className="flex min-w-0 flex-col">
                    <TruncatedNickname
                        nickname={entry.nickname}
                        className={`max-w-[140px] text-[14px] leading-[22px] tracking-[0.32px] sm:max-w-[220px] sm:text-[16px] ${
                            entry.isMe ? 'font-semibold text-[#00dbe9]' : 'font-semibold text-[#dee1fa]'
                        }`}
                    />
                    <span
                        className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] uppercase"
                        style={{ color: style.addrColor }}
                    >
                        {shortenAddress(entry.proxyAddress)}
                    </span>
                </span>
            </button>

            {/* Points */}
            <div className="flex w-[92px] shrink-0 flex-col items-end py-3 pr-2 pl-4 text-right sm:w-[212px] sm:pl-8">
                <span
                    className="font-space-grotesk text-[16px] leading-6 font-bold tracking-[0.18px] sm:text-[18px]"
                    style={{ color: style.pointsColor }}
                >
                    {formatAmount(entry.currentPoints, 0)}
                </span>
                <span className="font-space-grotesk text-[10px] leading-3 tracking-[1.4px] text-[#7df4ff]">
                    {formatAmount(entry.winningPercent, 1)}% {t('winRateSuffix')}
                </span>
            </div>

            {/* PnL */}
            <div className="hidden w-[241px] shrink-0 flex-col items-end py-3 pl-8 text-right sm:flex">
                <span className="text-[14px] leading-[22px] font-semibold text-[#dee1fa]">
                    {formatSignedUsd(entry.pnl, 2)}
                </span>
                <span className="text-[12px] leading-[18px] text-[#c4c5da]">
                    {entry.pnlPercent >= 0 ? '+' : ''}
                    {formatAmount(entry.pnlPercent, 1)}%
                </span>
            </div>

            {/* Trend */}
            <div className="hidden w-[172px] shrink-0 items-center justify-center py-4 pr-4 pl-8 sm:flex">
                <Sparkline
                    values={entry.pnlCurve}
                    className={entry.isMe ? 'text-[#00dbe9]' : 'text-[#9903e5]'}
                    color={entry.isMe ? '#00dbe9' : '#9903e5'}
                />
            </div>

            {/* Action */}
            <div className="flex w-[104px] shrink-0 justify-end px-4 py-4 sm:w-[134px]">
                <button
                    type="button"
                    onClick={entry.isMe ? handleClimb : handleOpenProfile}
                    className={`font-space-grotesk rounded-[2px] px-2 py-1 text-[10px] font-medium tracking-[1.4px] uppercase transition-transform hover:scale-[1.03] active:scale-[0.97] ${
                        entry.isMe ? 'bg-[#2547ff] text-[#d9dcff]' : 'bg-[#25293b] text-[#dee1fa]'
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
    const [page, setPage] = useState(1);
    const { items, totalCount, totalPages, isLoading } = useLeaderboardPage(page);

    return (
        <section className="flex w-full flex-col gap-4">
            <SectionHeader
                title={t('title')}
                right={
                    <span className="font-space-grotesk hidden text-[11px] font-medium tracking-[0.55px] text-[#8b8fa8] sm:block">
                        {t('autoRefresh')}
                    </span>
                }
            />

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
                            <span className="font-space-grotesk w-[172px] px-8 py-2 text-center text-[11px] font-bold tracking-[1.32px] text-[#c4c5da] uppercase">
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
                                    <LeaderboardRow key={`${entry.rank}-${entry.proxyAddress}`} entry={entry} />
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
