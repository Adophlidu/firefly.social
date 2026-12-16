'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { ActivityButton } from '#/app/cs2/components/ActivityButton.js';
import { Countdown } from '#/app/cs2/components/Countdown.js';
import { useGlobalData } from '#/app/cs2/hooks/useGlobalData.js';

export const Hero = memo(function Hero() {
    const t = useTranslations('cs2.hero');
    const { activityStatus, activityStatusLoading, activityEndsAt, activityStateResolved } = useGlobalData();

    return (
        <section className="relative flex flex-col items-center px-4 pt-10 pb-12 text-center sm:pt-[137px]">
            <div
                aria-hidden
                className="pointer-events-none absolute top-10 left-1/2 h-[450px] w-full max-w-[850px] -translate-x-1/2 bg-[rgba(220,38,38,0.15)] blur-[140px]"
            />
            <div className="relative mb-8 flex flex-col items-start">
                <span className="font-display text-2xl leading-9 font-medium tracking-[0.1em] text-white sm:text-3xl">
                    {t('league')}
                </span>
                <span className="text-cs2-gold font-mono text-xs font-bold tracking-[0.3em]">{t('location')}</span>
            </div>
            <h1 className="font-display relative text-5xl leading-none font-medium tracking-[-0.025em] text-white uppercase drop-shadow-[0_4px_3px_rgba(0,0,0,0.1)] sm:text-8xl">
                {t('titleLead')} <span className="text-cs2-red">{t('titleAccent')}</span>
            </h1>
            <p className="font-rajdhani text-cs2-text-soft relative mt-3 mb-8 text-sm font-bold tracking-[0.1em] uppercase sm:text-lg">
                {t('subtitle')}
            </p>
            {activityStatusLoading ? (
                <div className="relative mb-8">
                    <Countdown target={null} label={t('endsIn')} skeleton />
                </div>
            ) : activityStatus === 'active' ? (
                <div className="relative mb-8">
                    <Countdown target={activityEndsAt} label={t('endsIn')} loading={!activityStateResolved} />
                </div>
            ) : null}
            <div className="relative">
                <ActivityButton />
            </div>
        </section>
    );
});
