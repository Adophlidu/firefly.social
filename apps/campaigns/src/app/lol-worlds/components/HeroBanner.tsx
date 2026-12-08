'use client';

import { useCountdown } from '@dimensiondev/campaign/time/useCountdown';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { useLogin, useLoginState } from '#/app/lol-worlds/hooks/campaignHooks.js';
import { useContestProfile } from '#/app/lol-worlds/hooks/useContestProfile.js';
import { useGlobalData } from '#/app/lol-worlds/hooks/useGlobalData.js';
import heroKeyArt from '#/app/lol-worlds/images/hero-key-art.jpg';
import { captureJoinClick } from '#/app/lol-worlds/telemetry/captureLolEvent.js';

function pad(value: number) {
    return value.toString().padStart(2, '0');
}

function BoltIcon() {
    return (
        <svg width="14" height="17" viewBox="0 0 13.3333 16.6667" fill="none" aria-hidden>
            <path
                d="M5.45833 13.5L9.77083 8.33333H6.4375L7.04167 3.60417L3.1875 9.16667H6.08333L5.45833 13.5V13.5M3.33333 16.6667L4.16667 10.8333H0L7.5 0H9.16667L8.33333 6.66667H13.3333L5 16.6667H3.33333V16.6667"
                fill="#D9DCFF"
            />
        </svg>
    );
}

interface HeroBannerProps {
    onSignup: () => void;
}

export const HeroBanner = memo(function HeroBanner({ onSignup }: HeroBannerProps) {
    const t = useTranslations('lol.hero');
    const tCta = useTranslations('lol.cta');
    const { activityStatus, activityStartsAt, activityEndsAt, activityInfoResolved } = useGlobalData();
    const loginState = useLoginState();
    const { profile } = useContestProfile();
    const [, triggerLogin] = useLogin();

    const target = activityStatus === 'not_started' && activityStartsAt ? activityStartsAt : activityEndsAt;
    const { days, hours, minutes, seconds } = useCountdown(target);

    const isLoggedIn = !!loginState.data;
    const joined = !!profile?.joined;

    const handleCta = async () => {
        void captureJoinClick();
        if (!isLoggedIn) {
            await triggerLogin();
            return;
        }
        if (!joined) onSignup();
    };

    const ctaLabel = !isLoggedIn ? tCta('login') : !joined ? tCta('join') : tCta('joined');

    const units = [
        { value: pad(days), label: 'D' },
        { value: pad(hours), label: 'H' },
        { value: pad(minutes), label: 'M' },
        { value: pad(seconds), label: 'S' },
    ];

    return (
        <section className="relative w-full">
            {/* Key art backdrop */}
            <div className="relative h-[420px] w-full overflow-hidden sm:h-[497px]">
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={heroKeyArt.src}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover object-top"
                    />
                </div>
                {/* Atmospheric scrims */}
                <div className="via-1/2 absolute inset-0 bg-gradient-to-t from-[#0e1224] via-[rgba(14,18,36,0.4)] to-[rgba(14,18,36,0)]" />
                <div className="via-1/2 absolute inset-0 bg-gradient-to-r from-[rgba(9,13,30,0.95)] via-[rgba(9,13,30,0.8)] to-[rgba(9,13,30,0)]" />

                <div className="absolute inset-0 py-8 sm:py-10">
                    <div className="mx-auto flex h-full w-full max-w-[1184px] flex-col justify-between px-4 sm:px-12">
                        {/* Status badges */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1 rounded-[2px] bg-[rgba(23,27,44,0.8)] px-2 py-1 backdrop-blur-[6px]">
                                <span className="lol-live-dot size-[10px] rounded-full bg-[#00dbe9]" />
                                <span className="font-space-grotesk text-[10px] font-bold tracking-[0.55px] text-[#00dbe9] uppercase sm:text-[11px]">
                                    {t('badgeLive')}
                                </span>
                                <span className="font-space-grotesk px-1 text-[16px] font-normal text-[#444657]">
                                    {'//'}
                                </span>
                                <span className="font-space-grotesk text-[9px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase sm:text-[10px]">
                                    {t('badgeFinals')}
                                </span>
                            </div>
                        </div>

                        {/* Title monolith + CTAs */}
                        <div className="flex max-w-[672px] flex-col gap-4 pb-2 sm:pb-6">
                            <div className="flex flex-col gap-1">
                                <span className="font-space-grotesk text-[10px] font-bold tracking-[1.1px] text-[#bbc3ff] uppercase sm:text-[11px]">
                                    {t('dates')}
                                </span>
                                <h1 className="drop-shadow-[0px_4px_6px_rgba(0,0,0,0.9)]">
                                    <span className="font-bungee block text-[30px] leading-10 tracking-[-0.8px] text-[#dee1fa] uppercase sm:text-[48px] sm:leading-[60px] sm:tracking-[-1.2px]">
                                        {t('titleLine1')}
                                    </span>
                                    <span className="font-anton block text-[30px] leading-10 tracking-[-0.8px] text-[#7df4ff] uppercase sm:text-[48px] sm:leading-[60px] sm:tracking-[-1.2px]">
                                        {t('titleLine2')}
                                    </span>
                                </h1>
                                <p className="max-w-[576px] text-[14px] leading-6 text-[#c4c5da] drop-shadow-[0px_2px_4px_rgba(0,0,0,0.8)] sm:text-[16px]">
                                    {t('subtitle')}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-4">
                                <button
                                    type="button"
                                    onClick={handleCta}
                                    className="flex items-center gap-[6px] rounded-[2px] bg-[#2547ff] px-6 py-2 text-[#d9dcff] transition-transform hover:scale-[1.02] active:scale-[0.98] sm:px-[24px]"
                                >
                                    <BoltIcon />
                                    <span className="text-[15px] font-medium tracking-[1.1px] uppercase sm:text-[22px] sm:leading-[26px]">
                                        {ctaLabel}
                                    </span>
                                </button>

                                {/* Countdown */}
                                <div className="flex h-[42px] items-center gap-[6px] rounded-[2px] border border-[rgba(68,70,87,0.3)] bg-[rgba(9,13,30,0.8)] px-[9px] py-[5px] backdrop-blur-[6px]">
                                    <span className="size-2 rounded-full bg-[#00dbe9]" />
                                    {activityInfoResolved ? (
                                        units.map((unit) => (
                                            <span key={unit.label} className="flex items-center gap-[3px]">
                                                <span className="font-anton text-[18px] leading-[26px] tracking-[1.1px] text-[#dee1fa] sm:text-[22px]">
                                                    {unit.value}
                                                </span>
                                                <span className="font-anton text-[10px] leading-[12px] tracking-[1.4px] text-[#00dbe9]">
                                                    {unit.label}
                                                </span>
                                            </span>
                                        ))
                                    ) : (
                                        <span className="h-6 w-[180px] animate-pulse rounded-[2px] bg-white/10 sm:w-[228px]" />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Iconic tournament banner strip — mobile keeps the slogan row only (PM direction) */}
            <div className="w-full overflow-clip bg-[#2547ff] py-2">
                <div className="mx-auto flex w-full max-w-[1184px] items-center justify-between px-4 sm:px-12">
                    <div className="flex items-center gap-4">
                        <span className="font-anton text-[24px] leading-8 tracking-[-1.2px] text-[#d9dcff] uppercase sm:text-[48px] sm:leading-12 sm:tracking-[-2.4px]">
                            {t('stripSlogan')}
                        </span>
                        <span className="font-anton hidden text-[22px] leading-[26px] tracking-[1.1px] text-[rgba(217,220,255,0.6)] sm:block">
                            {'//'}
                        </span>
                        <span className="font-space-grotesk hidden text-[10px] font-bold tracking-[1.3px] text-[#d9dcff] uppercase opacity-90 sm:block sm:text-[13px] sm:leading-4">
                            {t('stripSub')}
                        </span>
                    </div>
                    <div className="hidden items-center gap-1 sm:flex">
                        <span className="font-anton text-[20px] leading-9 tracking-[1.6px] text-[#d9dcff] uppercase sm:text-[32px]">
                            {t('stripWorlds')}
                        </span>
                        <span className="font-anton text-[20px] leading-9 tracking-[1.6px] text-[#7df4ff] uppercase sm:text-[32px]">
                            {'26'}
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
});
