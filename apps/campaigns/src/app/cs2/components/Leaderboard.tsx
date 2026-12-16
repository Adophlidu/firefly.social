'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, type ReactNode, useState } from 'react';
import { toast } from 'sonner';

import { FireflyLink } from '#/app/cs2/components/FireflyLink.js';
import { Pagination } from '#/app/cs2/components/Pagination.js';
import { SectionTitle } from '#/app/cs2/components/SectionTitle.js';
import { LEADERBOARD_PAGE_SIZE } from '#/app/cs2/constants/cs2Config.js';
import { formatPnl, formatUsd } from '#/app/cs2/helpers/formatAmount.js';
import { openPredictorProfile, predictorProfilePath } from '#/app/cs2/helpers/navigation.js';
import { useLeaderboardPage } from '#/app/cs2/hooks/useCampaign.js';
import CrownBronze from '#/app/cs2/images/crown-bronze.svg';
import CrownGold from '#/app/cs2/images/crown-gold.svg';
import CrownSilver from '#/app/cs2/images/crown-silver.svg';
import type { LeaderboardEntry, LeaderboardSelf } from '#/app/cs2/services/cs2Major/index.js';

/** Gold, silver and bronze treatments for the podium rows. */
const PODIUM = [
    {
        Crown: CrownGold,
        row: 'border-l-4 border-b border-l-cs2-gold border-b-cs2-gold bg-[rgba(20,21,26,0.7)]',
        badge: 'border-cs2-gold bg-[rgba(217,170,67,0.2)]',
        rank: 'text-cs2-gold',
        avatar: 'border-cs2-gold bg-[rgba(217,170,67,0.2)] text-cs2-gold',
        reward: 'text-cs2-gold',
    },
    {
        Crown: CrownSilver,
        row: 'border-l-4 border-b border-l-cs2-silver border-b-cs2-silver bg-[rgba(20,21,26,0.5)]',
        badge: 'border-cs2-text-soft bg-[rgba(51,65,85,0.6)]',
        rank: 'text-cs2-silver',
        avatar: 'border-cs2-text-soft bg-cs2-line text-cs2-silver',
        reward: 'text-cs2-silver',
    },
    {
        Crown: CrownBronze,
        row: 'border-l-4 border-b border-l-cs2-bronze border-b-cs2-bronze bg-[rgba(20,21,26,0.5)]',
        badge: 'border-cs2-bronze bg-[rgba(69,26,3,0.6)]',
        rank: 'text-cs2-amber',
        avatar: 'border-cs2-bronze bg-[rgba(69,26,3,0.6)] text-cs2-amber',
        reward: 'text-cs2-bronze',
    },
];

function initials(name: string, length: number) {
    return name.replace(/^0x/i, '').slice(0, length).toUpperCase() || '?';
}

/** Keeps the text in place (so the box keeps its size) but paints it as a pulsing bar. */
const SKELETON_TEXT = 'animate-pulse bg-white/10 text-transparent select-none';

/** Rich-text <strong> tag for next-intl messages; module scope keeps the element type stable. */
function renderStrong(chunks: ReactNode) {
    return <strong className="text-white">{chunks}</strong>;
}

function Avatar({ entry, className, letters }: { entry: LeaderboardEntry; className: string; letters: number }) {
    if (entry.avatar.url) {
        return (
            // eslint-disable-next-line @next/next/no-img-element -- remote profile avatars.
            <img src={entry.avatar.url} alt="" width={32} height={32} className={cn('object-cover', className)} />
        );
    }
    return (
        <span className={cn('flex items-center justify-center font-mono text-xs font-bold', className)}>
            {initials(entry.nickname, letters)}
        </span>
    );
}

/** The two PnL periods; period 2 restarts from zero. */
const PERIODS = [1, 2] as const;

function Row({ entry }: { entry: LeaderboardEntry }) {
    const t = useTranslations('cs2.leaderboard');
    const podium = PODIUM[entry.rank - 1];
    const Crown = podium?.Crown;
    return (
        <div
            className={cn(
                'grid grid-cols-[64px_minmax(0,1fr)_88px_120px] items-center gap-2 px-4 sm:grid-cols-[96px_minmax(0,1fr)_120px_160px]',
                podium ? cn('h-[53px]', podium.row) : 'h-[53px] border-t border-[rgba(30,41,59,0.6)]',
            )}
        >
            <div className="flex items-center gap-1.5">
                {Crown ? (
                    <span className={cn('flex size-5 items-center justify-center rounded border', podium.badge)}>
                        <Crown width={12} height={12} />
                    </span>
                ) : null}
                <span className={cn('font-mono text-xs font-bold', podium?.rank ?? 'text-cs2-muted pl-1.5')}>
                    #{String(entry.rank).padStart(2, '0')}
                </span>
            </div>
            <FireflyLink
                path={predictorProfilePath(entry.id)}
                onOpen={() => {
                    openPredictorProfile(entry.id, entry.walletAddress).catch(() => toast.error(t('openProfileError')));
                }}
                className="flex min-w-0 cursor-pointer items-center gap-3 text-left hover:opacity-80"
            >
                <Avatar
                    entry={entry}
                    letters={podium ? 2 : 1}
                    className={cn(
                        'size-8 shrink-0 border',
                        podium?.avatar ?? 'border-cs2-line-strong bg-cs2-line text-cs2-silver',
                    )}
                />
                <span className="text-cs2-silver truncate font-mono text-xs font-bold">{entry.nickname}</span>
            </FireflyLink>
            <span className={cn('text-right font-mono text-xs font-bold', podium?.reward ?? 'text-cs2-text-soft')}>
                {entry.reward ? formatUsd(entry.reward) : ''}
            </span>
            <span
                className={cn(
                    'text-right font-mono font-bold',
                    podium ? 'text-sm' : 'text-xs',
                    entry.pnl < 0 ? 'text-cs2-red-soft' : 'text-cs2-green',
                )}
            >
                {formatPnl(entry.pnl)}
            </span>
        </div>
    );
}

function MyBar({
    entry,
    nickname,
    onRefresh,
    refreshing,
}: {
    entry: LeaderboardSelf | null;
    nickname: string;
    onRefresh: () => void;
    refreshing: boolean;
}) {
    const t = useTranslations('cs2.leaderboard');
    // Unchecked joiners are pending, not failed: only a checked miss gets the badge.
    const notQualified = !!entry?.checked && !entry.qualified;
    return (
        <div
            aria-busy={refreshing}
            className="flex items-center justify-between gap-3 border-2 border-[rgba(230,16,29,0.8)] bg-linear-to-r from-[rgba(230,16,29,0.2)] via-black to-[rgba(230,16,29,0.1)] p-3 shadow-[0_0_25px_0_rgba(230,16,29,0.3)] sm:p-[18px]"
        >
            <div className="flex min-w-0 items-center gap-3">
                <span className="bg-cs2-red font-display flex size-10 shrink-0 items-center justify-center text-base font-medium tracking-[0.05em] text-white">
                    {t('you')}
                </span>
                <span
                    className={cn(
                        'font-mono text-sm font-bold tracking-[0.05em]',
                        refreshing ? SKELETON_TEXT : 'text-cs2-red',
                    )}
                >
                    #{entry?.rank ?? '-'}
                </span>
                <span
                    className={cn(
                        'font-display truncate text-base font-medium tracking-[0.025em]',
                        refreshing ? SKELETON_TEXT : 'text-white',
                    )}
                >
                    {entry?.nickname ?? nickname}
                </span>
                {notQualified && !refreshing ? (
                    <span className="text-cs2-red shrink-0 border border-[rgba(230,16,29,0.6)] bg-[rgba(230,16,29,0.2)] px-2 font-mono text-[10px] leading-4 font-bold uppercase">
                        {t('notQualified')}
                    </span>
                ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-4 sm:gap-6">
                <div className="flex flex-col items-end">
                    <span className="text-cs2-muted font-mono text-[10px] tracking-[0.1em] uppercase">
                        {t('currentPnl')}
                    </span>
                    <span
                        className={cn(
                            'font-mono text-sm font-bold',
                            refreshing ? SKELETON_TEXT : (entry?.pnl ?? 0) < 0 ? 'text-cs2-red-soft' : 'text-cs2-green',
                        )}
                    >
                        {formatPnl(entry?.pnl ?? 0)}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={refreshing}
                    className="bg-cs2-red font-display hidden px-5 py-2.5 text-xs font-bold tracking-[0.1em] text-white uppercase disabled:opacity-60 sm:block"
                >
                    {t('update')}
                </button>
            </div>
        </div>
    );
}

interface LeaderboardProps {
    /** Show the pinned personal bar (joined users only). */
    showMyBar: boolean;
    nickname: string;
}

export const Leaderboard = memo(function Leaderboard({ showMyBar, nickname }: LeaderboardProps) {
    const t = useTranslations('cs2.leaderboard');
    const [page, setPage] = useState(1);
    const { data, isLoading, refetch } = useLeaderboardPage(page);
    // Only a click on Update skeletons the bar; page changes and background refetches don't.
    const [refreshing, setRefreshing] = useState(false);
    const period = data?.period ?? 1;

    const from = data?.totalCount ? (page - 1) * LEADERBOARD_PAGE_SIZE + 1 : 0;
    const to = Math.min(page * LEADERBOARD_PAGE_SIZE, data?.totalCount ?? 0);

    return (
        <section className="border-cs2-line bg-cs2-panel relative flex flex-col gap-6 border p-4 sm:p-10">
            <div className="border-cs2-line flex flex-col gap-3 border-b pb-6">
                <SectionTitle glow>{t('title')}</SectionTitle>
                <div className="flex flex-wrap gap-2">
                    {PERIODS.map((item) => {
                        const active = item === period;
                        return (
                            <span
                                key={item}
                                className={cn(
                                    'flex items-center gap-2 border px-3 py-1 font-mono text-[11px] uppercase sm:text-xs',
                                    active
                                        ? 'text-cs2-red border-[rgba(230,16,29,0.6)] bg-[rgba(230,16,29,0.2)] font-bold shadow-[0_0_15px_0_rgba(230,16,29,0.2)]'
                                        : 'border-cs2-line text-cs2-muted bg-black/60',
                                )}
                            >
                                {active ? <span aria-hidden className="bg-cs2-red size-2 rounded-full" /> : null}
                                {item === 1 ? t('phase1') : t('phase2')}
                            </span>
                        );
                    })}
                </div>
            </div>

            <div className="cs2-scroll-x border-cs2-line snap-x snap-mandatory scroll-pl-4 overflow-x-auto border bg-[rgba(20,21,26,0.4)]">
                <div className="min-w-[560px]">
                    <div className="border-cs2-line text-cs2-muted grid grid-cols-[64px_minmax(0,1fr)_88px_120px] gap-2 border-b bg-black/90 px-4 py-3 font-mono text-xs font-bold tracking-[0.05em] uppercase sm:grid-cols-[96px_minmax(0,1fr)_120px_160px]">
                        <span className="snap-start snap-always">{t('rank')}</span>
                        <span className="snap-start snap-always">{t('predictor')}</span>
                        <span className="snap-start snap-always text-right">{t('reward')}</span>
                        <span className="snap-start snap-always text-right">{t('pnl')}</span>
                    </div>
                    {isLoading ? (
                        <p className="text-cs2-muted py-16 text-center font-mono text-xs">{t('loading')}</p>
                    ) : data?.items.length ? (
                        data.items.map((entry) => <Row key={entry.id} entry={entry} />)
                    ) : (
                        <p className="text-cs2-muted px-4 py-16 text-center font-mono text-xs">{t('empty')}</p>
                    )}
                </div>
            </div>

            {showMyBar ? (
                <div className="sticky bottom-4 z-10">
                    <MyBar
                        entry={data?.self ?? null}
                        nickname={nickname}
                        refreshing={refreshing || isLoading}
                        onRefresh={() => {
                            setRefreshing(true);
                            void refetch().finally(() => setRefreshing(false));
                        }}
                    />
                </div>
            ) : null}

            <div className="border-cs2-line flex flex-col items-center justify-between gap-4 border-t pt-6 sm:flex-row">
                <p className="text-cs2-faint font-mono text-xs uppercase">
                    {t.rich('showing', {
                        from,
                        to,
                        total: data?.totalCount ?? 0,
                        strong: renderStrong,
                    })}
                </p>
                <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
            </div>
        </section>
    );
});
