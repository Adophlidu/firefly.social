'use client';

import { useNativeApp } from '@dimensiondev/campaign/bridge/useNativeApp';
import { polymarketEventPath } from '@dimensiondev/campaign/polymarket/paths';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { openFireflyPage } from '#/app/lol-worlds/campaign.js';
import { LOL_CATEGORY_PATH } from '#/app/lol-worlds/constants/lolConfig.js';
import { formatAmount } from '#/app/lol-worlds/helpers/formatAmount.js';
import { openBetEventPage } from '#/app/lol-worlds/helpers/openBetEvent.js';
import { useLogin, useLoginState } from '#/app/lol-worlds/hooks/campaignHooks.js';
import { useContestProfile } from '#/app/lol-worlds/hooks/useContestProfile.js';
import { useLiveMatchPrices } from '#/app/lol-worlds/hooks/useLiveMatchPrices.js';
import { useLolMatches } from '#/app/lol-worlds/hooks/useLolMatches.js';
import type { LolMatch, LolTeam } from '#/app/lol-worlds/services/markets/types.js';
import {
    captureBetClick,
    captureMarketViewClick,
    captureRedirectClick,
} from '#/app/lol-worlds/telemetry/captureLolEvent.js';

function formatVolume(volume: number): string {
    if (volume >= 1_000_000) return `$${formatAmount(volume / 1_000_000, 2)}M`;
    if (volume >= 1_000) return `$${formatAmount(volume / 1_000, 2)}K`;
    return `$${formatAmount(volume, 0)}`;
}

/**
 * Option-chip fallbacks when gamma carries no team color — the same
 * green/red side defaults the bet detail page shows (BetEventClient).
 */
const HOME_CHIP_FALLBACK = '#48AD3C';
const AWAY_CHIP_FALLBACK = '#FF564D';

function cents(price: number | null): string {
    if (price === null) return '--¢';
    return `${Math.round(price * 100)}¢`;
}

/**
 * Compact team code matching the bet detail page: Polymarket's abbreviation
 * ("gen" → GEN, "ig1" → IG1) when present; derived from the name otherwise.
 */
function teamCode(team: LolTeam): string {
    if (team.code) return team.code.toUpperCase();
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
    color,
    onClick,
    label,
}: {
    team: LolTeam;
    short: string;
    /** Team brand color — keeps the option chip in sync with the bet detail page. */
    color: string;
    onClick: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="flex w-full items-center justify-between gap-2 rounded-[4px] bg-[#25293b] p-2 transition-colors hover:bg-[#2b3044] lg:max-w-[325px] lg:flex-1"
        >
            <span className="flex min-w-0 items-center gap-[6px]">
                <span className="truncate text-[14px] leading-[22px] font-semibold tracking-[0.32px] text-[#dee1fa] lg:text-[16px]">
                    {team.name}
                </span>
            </span>
            <span
                className="font-anton shrink-0 rounded-[2px] px-2 py-1 text-[20px] leading-[26px] tracking-[1.1px] text-white lg:text-[22px]"
                style={{ backgroundColor: color }}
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
            await openFireflyPage(polymarketEventPath(match.slug));
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    return (
        <div className="flex w-full flex-col gap-3 rounded-[8px] bg-[#1b1f30] p-4 shadow-[0px_8px_10px_-6px_rgba(0,0,0,0.1)] lg:flex-row lg:items-stretch lg:justify-between">
            {/* Status + volume — badge top-aligned, volume bottom-aligned with the team buttons */}
            <div className="flex shrink-0 flex-col gap-1 lg:w-[140px] lg:justify-between">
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
            <div className="flex w-full flex-col gap-2 lg:max-w-[672px] lg:flex-row lg:items-stretch lg:justify-between">
                <TeamButton
                    team={home}
                    short={teamCode(home)}
                    color={home.color ?? HOME_CHIP_FALLBACK}
                    onClick={() => void handleBet(0)}
                    label={`${t('betOn')} ${home.name}`}
                />
                <TeamButton
                    team={away}
                    short={teamCode(away)}
                    color={away.color ?? AWAY_CHIP_FALLBACK}
                    onClick={() => void handleBet(1)}
                    label={`${t('betOn')} ${away.name}`}
                />
            </div>

            {/* CTA — stretched to the team-button height so top/bottom edges align */}
            <div className="flex shrink-0 justify-end lg:items-stretch">
                {match.isLive ? (
                    <button
                        type="button"
                        onClick={() => void handleBet(0)}
                        className="w-full rounded-[2px] bg-[#2547ff] px-4 py-2 text-[15px] font-medium tracking-[1.1px] text-[#d9dcff] uppercase transition-transform hover:scale-[1.02] active:scale-[0.98] lg:w-[128px] lg:text-center lg:text-[18px] lg:leading-[26px]"
                    >
                        {t('betNow')}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleView}
                        className="w-full rounded-[2px] bg-[#25293b] px-4 py-2 text-[15px] font-medium tracking-[1.1px] text-[#dee1fa] uppercase transition-transform hover:scale-[1.02] active:scale-[0.98] lg:w-[128px] lg:text-center lg:text-[18px] lg:leading-[26px]"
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

/** The fade height (h-20); also the scroll runway it dims over. */
const FADE_PX = 80;

export const ActiveMarkets = memo(function ActiveMarkets({ onSignup }: ActiveMarketsProps) {
    const t = useTranslations('lol.markets');
    const isNativeApp = useNativeApp();
    const matchesQuery = useLolMatches();
    const loginState = useLoginState();
    const [, triggerLogin] = useLogin();
    const { profile } = useContestProfile();
    const listRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    // 0 when there is nothing below the fold; rises with the remaining scroll.
    const [fadeOpacity, setFadeOpacity] = useState(0);

    // Design: a flat list — every open fixture, live ones first.
    const matches = useMemo(
        () => (matchesQuery.data ?? []).slice().sort((a, b) => Number(b.isLive) - Number(a.isLive)),
        [matchesQuery.data],
    );

    const assetIds = useMemo(() => {
        const ids: string[] = [];
        for (const match of matches) {
            if (match.home.assetId) ids.push(match.home.assetId);
            if (match.away.assetId) ids.push(match.away.assetId);
        }

        return ids;
    }, [matches]);

    const prices = useLiveMatchPrices(assetIds);

    useEffect(() => {
        const list = listRef.current;
        const content = contentRef.current;
        if (!list || !content) return;
        // Dim the fade with the remaining scroll so it clears the last row at the bottom.
        const measure = () => {
            const remaining = list.scrollHeight - list.clientHeight - list.scrollTop;
            setFadeOpacity(remaining <= 1 ? 0 : Math.min(1, remaining / FADE_PX));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(content);
        list.addEventListener('scroll', measure, { passive: true });
        return () => {
            observer.disconnect();
            list.removeEventListener('scroll', measure);
        };
    }, [matches.length]);

    const handleViewAll = async () => {
        await captureRedirectClick('view_all_markets');

        try {
            await openFireflyPage(LOL_CATEGORY_PATH);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    return (
        <section className="flex w-full flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-anton text-[26px] leading-8 tracking-[1.04px] text-[#dee1fa] uppercase sm:text-[32px] sm:leading-9 sm:tracking-[1.28px]">
                    {t('title')}
                </h2>
                {/* Web-only — hidden inside the native app webview. */}
                {isNativeApp ? null : (
                    <button
                        type="button"
                        onClick={handleViewAll}
                        className="font-space-grotesk rounded-[2px] border border-[rgba(68,70,87,0.6)] px-3 py-[6px] text-[11px] font-bold tracking-[1.4px] text-[#dee1fa] uppercase transition-colors hover:border-[#00dbe9] hover:text-[#00dbe9]"
                    >
                        {t('viewAll')}
                    </button>
                )}
            </div>

            {matchesQuery.isLoading ? (
                <div className="flex flex-col gap-4">
                    {Array.from({ length: 3 }, (_, i) => (
                        <div key={i} className="h-[110px] animate-pulse rounded-[8px] bg-[#1b1f30]" />
                    ))}
                </div>
            ) : matches.length ? (
                // One content block with its own scroll (Figma): rows beyond the
                // cap are clipped by the fade instead of stretching the page.
                <div className="relative">
                    <div ref={listRef} className="lol-scroll-y max-h-[440px] overflow-y-auto lg:max-h-[336px]">
                        <div ref={contentRef} className="flex flex-col gap-4">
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
                    </div>
                    <div
                        aria-hidden
                        style={{ height: FADE_PX, opacity: fadeOpacity }}
                        className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-(--lol-bg)"
                    />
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
