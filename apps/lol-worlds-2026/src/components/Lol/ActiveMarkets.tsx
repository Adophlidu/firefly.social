'use client';

import { useTranslations } from 'next-intl';
import { memo, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { formatAmount } from '#/helpers/formatAmount.js';
import { openBetEventPage } from '#/helpers/openBetEvent.js';
import { openLolCategory } from '#/helpers/openLolCategory.js';
import { openPolymarketEventDetail } from '#/helpers/openPolymarketEvent.js';
import { useContestProfile } from '#/hooks/useContestProfile.js';
import { useLiveMatchPrices } from '#/hooks/useLiveMatchPrices.js';
import { useLogin, useLoginState } from '#/hooks/useLogin.js';
import { useLolMatches } from '#/hooks/useLolMatches.js';
import {
    captureBetClick,
    captureMarketViewClick,
    captureRedirectClick,
} from '#/providers/telemetry/captureLolEvent.js';
import type { LolMatch, LolTeam } from '#/services/markets/types.js';

type MarketTab = 'all' | 'live' | 'upcoming';

function formatVolume(volume: number): string {
    if (volume >= 1_000_000) return `$${formatAmount(volume / 1_000_000, 2)}M`;
    if (volume >= 1_000) return `$${formatAmount(volume / 1_000, 2)}K`;
    return `$${formatAmount(volume, 0)}`;
}

/** Price chip: live leader = purple, live underdog = teal, otherwise dark. */
function priceChipClass(isLive: boolean, isLeader: boolean): string {
    if (isLive && isLeader) return 'bg-[#9903e5] text-[#f3d7ff]';
    if (isLive) return 'bg-[#006d74] text-[#5df2ff]';
    return 'bg-[#090d1e] text-[#dee1fa]';
}

function cents(price: number | null): string {
    if (price === null) return '--¢';
    return `${Math.round(price * 100)}¢`;
}

/** Compact team code: "Gen.G Esports" → GEN, "T1 Telecom" → T1, "Weibo Gaming" → WEI. */
function teamCode(team: LolTeam): string {
    if (team.code) return team.code;
    const tokens = team.name.trim().split(/\s+/);
    const first = tokens[0].replace(/[^A-Za-z0-9]/g, '');
    if (first.length <= 3) return first.toUpperCase();
    if (tokens.length >= 3)
        return tokens
            .slice(0, 3)
            .map((t) => t[0])
            .join('')
            .toUpperCase();
    return first.slice(0, 3).toUpperCase();
}

function TeamButton({
    team,
    short,
    isLive,
    isLeader,
    onClick,
    label,
}: {
    team: LolTeam;
    short: string;
    isLive: boolean;
    isLeader: boolean;
    onClick: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="flex w-full items-center justify-between gap-2 rounded-[4px] bg-[#25293b] p-2 transition-colors hover:bg-[#2b3044] sm:w-[325px]"
        >
            <span className="flex min-w-0 items-center gap-[6px]">
                <span className="font-anton flex size-8 shrink-0 items-center justify-center rounded-[2px] bg-[#303447] pt-[6%] text-[20px] leading-6 tracking-[1.1px] text-[#dee1fa]">
                    {team.initial}
                </span>
                <span className="truncate text-[14px] leading-[22px] font-semibold tracking-[0.32px] text-[#dee1fa] sm:text-[16px]">
                    {team.name}
                </span>
            </span>
            <span
                className={`font-anton shrink-0 rounded-[2px] px-2 py-1 text-[20px] leading-[26px] tracking-[1.1px] sm:text-[22px] ${priceChipClass(
                    isLive,
                    isLeader,
                )}`}
            >
                {short} {cents(team.price)}
            </span>
        </button>
    );
}

interface MatchCardProps {
    match: LolMatch;
    prices: Record<string, number>;
    joined: boolean;
    isLoggedIn: boolean;
    onSignup: () => void;
    onLogin: () => void;
}

const MatchCard = memo(function MatchCard({ match, prices, joined, isLoggedIn, onSignup, onLogin }: MatchCardProps) {
    const t = useTranslations('lol.markets');

    const home = useMemo(
        () =>
            match.home.assetId && prices[match.home.assetId] !== undefined
                ? { ...match.home, price: prices[match.home.assetId] }
                : match.home,
        [match.home, prices],
    );
    const away = useMemo(
        () =>
            match.away.assetId && prices[match.away.assetId] !== undefined
                ? { ...match.away, price: prices[match.away.assetId] }
                : match.away,
        [match.away, prices],
    );

    const startDate = useMemo(() => {
        if (!match.startDate) return null;
        const date = new Date(match.startDate);
        if (Number.isNaN(date.getTime())) return null;
        return date;
    }, [match.startDate]);

    const timeLabel = match.isLive
        ? `LIVE${match.period ? ` ${match.period.toUpperCase()}` : ''}`
        : startDate
          ? startDate.toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
            })
          : '—';

    // Design: the favorite shows the accent chip on live rows.
    const leaderIsHome = (home.price ?? 0) >= (away.price ?? 0);

    const handleBet = async (outcome: number) => {
        await captureBetClick(match.slug, outcome, match.isLive);
        if (!isLoggedIn) {
            onLogin();
            return;
        }
        if (!joined) {
            onSignup();
            return;
        }

        try {
            await openBetEventPage(match.slug, { outcome });
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleView = async () => {
        await captureMarketViewClick(match.slug, match.isLive);

        try {
            await openPolymarketEventDetail(match.slug);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    return (
        <div className="flex w-full flex-col gap-3 rounded-[8px] bg-[#1b1f30] p-4 shadow-[0px_8px_10px_-6px_rgba(0,0,0,0.1)] sm:flex-row sm:items-stretch sm:justify-between">
            {/* Status + volume — badge top-aligned, volume bottom-aligned with the team buttons */}
            <div className="flex shrink-0 flex-col gap-1 sm:w-[140px] sm:justify-between">
                {match.isLive ? (
                    <span className="flex w-fit items-center gap-1 rounded-[2px] bg-[#93000a] px-1 py-[2px]">
                        <span className="lol-live-dot size-[6px] rounded-full bg-[#ffb4ab]" />
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#ffdad6] uppercase">
                            {timeLabel}
                        </span>
                    </span>
                ) : (
                    <span className="font-space-grotesk w-fit rounded-[2px] bg-[#25293b] px-1 py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                        {timeLabel}
                    </span>
                )}
                <p className="flex items-end gap-[6px] whitespace-nowrap">
                    <span className="font-space-grotesk text-[16px] leading-[22px] font-semibold tracking-[0.32px] text-[#7df4ff]">
                        {formatVolume(match.volume)}
                    </span>
                    <span className="text-[12px] leading-[18px] text-[#c4c5da]">{t('volumeShort')}</span>
                </p>
            </div>

            {/* Teams */}
            <div className="flex w-full flex-col gap-2 sm:max-w-[672px] sm:flex-row sm:items-stretch sm:justify-between">
                <TeamButton
                    team={home}
                    short={teamCode(home)}
                    isLive={match.isLive}
                    isLeader={leaderIsHome}
                    onClick={() => void handleBet(0)}
                    label={`${t('betOn')} ${home.name}`}
                />
                <TeamButton
                    team={away}
                    short={teamCode(away)}
                    isLive={match.isLive}
                    isLeader={!leaderIsHome}
                    onClick={() => void handleBet(1)}
                    label={`${t('betOn')} ${away.name}`}
                />
            </div>

            {/* CTA — stretched to the team-button height so top/bottom edges align */}
            <div className="flex shrink-0 justify-end sm:items-stretch">
                {match.isLive ? (
                    <button
                        type="button"
                        onClick={() => void handleBet(0)}
                        className="w-full rounded-[2px] bg-[#2547ff] px-4 py-2 text-[15px] font-medium tracking-[1.1px] text-[#d9dcff] uppercase transition-transform hover:scale-[1.02] active:scale-[0.98] sm:w-[128px] sm:text-center sm:text-[18px] sm:leading-[26px]"
                    >
                        {t('betNow')}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleView}
                        className="w-full rounded-[2px] bg-[#25293b] px-4 py-2 text-[15px] font-medium tracking-[1.1px] text-[#dee1fa] uppercase transition-transform hover:scale-[1.02] active:scale-[0.98] sm:w-[128px] sm:text-center sm:text-[18px] sm:leading-[26px]"
                    >
                        {t('view')}
                    </button>
                )}
            </div>
        </div>
    );
});

interface ActiveMarketsProps {
    onSignup: () => void;
}

export const ActiveMarkets = memo(function ActiveMarkets({ onSignup }: ActiveMarketsProps) {
    const t = useTranslations('lol.markets');
    const [tab, setTab] = useState<MarketTab>('all');
    const matchesQuery = useLolMatches();
    const loginState = useLoginState();
    const [, triggerLogin] = useLogin();
    const { profile } = useContestProfile();

    const matches = useMemo(() => {
        const all = matchesQuery.data ?? [];
        switch (tab) {
            case 'live':
                return all.filter((match) => match.isLive);
            case 'upcoming':
                return all.filter((match) => !match.isLive);
            default:
                return all;
        }
    }, [matchesQuery.data, tab]);

    const assetIds = useMemo(() => {
        const ids: string[] = [];
        for (const match of matches) {
            if (match.home.assetId) ids.push(match.home.assetId);
            if (match.away.assetId) ids.push(match.away.assetId);
        }

        return ids;
    }, [matches]);

    const prices = useLiveMatchPrices(assetIds);

    const handleViewAll = async () => {
        await captureRedirectClick('view_all_markets');
        await openLolCategory();
    };

    const tabs: Array<{ key: MarketTab; label: string }> = [
        { key: 'all', label: t('tabAll') },
        { key: 'live', label: t('tabLive') },
        { key: 'upcoming', label: t('tabUpcoming') },
    ];

    return (
        <section className="flex w-full flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-anton text-[26px] leading-8 tracking-[1.04px] text-[#dee1fa] uppercase sm:text-[32px] sm:leading-9 sm:tracking-[1.28px]">
                    {t('title')}
                </h2>
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-[2px] bg-[#171b2c] p-1">
                        {tabs.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setTab(item.key)}
                                aria-current={tab === item.key}
                                className={`font-space-grotesk rounded-[2px] px-3 py-[5px] text-[11px] font-bold tracking-[1.4px] uppercase transition-colors ${
                                    tab === item.key
                                        ? 'bg-[#2547ff] text-[#d9dcff]'
                                        : 'text-[#c4c5da] hover:text-[#dee1fa]'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={handleViewAll}
                        className="font-space-grotesk rounded-[2px] border border-[rgba(68,70,87,0.6)] px-3 py-[6px] text-[11px] font-bold tracking-[1.4px] text-[#dee1fa] uppercase transition-colors hover:border-[#00dbe9] hover:text-[#00dbe9]"
                    >
                        {t('viewAll')}
                    </button>
                </div>
            </div>

            {matchesQuery.isLoading ? (
                <div className="flex flex-col gap-4">
                    {Array.from({ length: 3 }, (_, i) => (
                        <div key={i} className="h-[110px] animate-pulse rounded-[8px] bg-[#1b1f30]" />
                    ))}
                </div>
            ) : matches.length ? (
                <div className="flex flex-col gap-4">
                    {matches.map((match) => (
                        <MatchCard
                            key={match.id}
                            match={match}
                            prices={prices}
                            joined={!!profile?.joined}
                            isLoggedIn={!!loginState.data}
                            onSignup={onSignup}
                            onLogin={() => void triggerLogin()}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center gap-2 rounded-[8px] bg-[#1b1f30] px-6 py-12 text-center">
                    <span className="font-space-grotesk text-[13px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                        {t('emptyTitle')}
                    </span>
                    <span className="text-[13px] leading-6 text-[#8b8fa8]">{t('emptyCopy')}</span>
                </div>
            )}
        </section>
    );
});
