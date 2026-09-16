'use client';

import { Trans, useLingui } from '@lingui/react/macro';
import NextImage from 'next/image.js';
import { memo } from 'react';

import { CountdownTimer } from '#/components/CountdownTimer.js';

// TS7's NodeNext resolution reads the default export as the whole module namespace here
// (see apps/web/src/esm/Image.ts, which hits the same thing).
const Image = NextImage as unknown as typeof NextImage.default;

export const Hero = memo(function Hero() {
    // useLingui (not the bare `t` macro) subscribes this component to I18nContext, so the
    // alt text re-renders when LinguiClientProvider switches locale — a plain `t` import
    // would read the un-activated module-level @lingui/core singleton during prerendering.
    const { t } = useLingui();

    return (
        <section className="space-y-6 sm:space-y-16" data-purpose="hero-banner">
            {/* Big Expressive Comic Title */}
            <div className="mx-auto max-w-3xl space-y-5 text-center sm:space-y-4">
                <div className="bg-brand-yellow text-brand-border font-bungee inline-flex -rotate-1 transform items-center gap-2 rounded-full border-[2.1px] px-[13px] py-1.5 text-[8.4px] tracking-[0.42px] uppercase shadow-[2.1px_2.1px_0_#1a1818] sm:mb-8 sm:border-[3.5px] sm:px-4 sm:text-xs sm:tracking-wider sm:shadow-[3px_3px_0_#1a1818]">
                    <span>
                        🌶️ <Trans>TOKEN2049 SINGAPORE EXCLUSIVE EVENT</Trans>
                    </span>
                </div>
                <h1 className="font-rise text-brand-cream text-[56px] leading-[0.9] tracking-[1.25px] uppercase text-shadow-[2.8px_2.8px_0_#1a1818] sm:text-7xl sm:tracking-wide sm:text-shadow-[4px_4px_0_#1a1818] md:text-[90px]">
                    WEB3 HOTPOT
                    <br />
                    <span className="text-brand-yellow">GIVEAWAY!</span>
                </h1>
                <p className="text-brand-cream/95 font-fredoka mx-auto max-w-2xl text-[12.5px] leading-[16.75px] font-semibold drop-shadow-md sm:text-xl sm:leading-snug">
                    <Trans>
                        During Token2049 Singapore, complete simple social quests for a chance to win{' '}
                        <span className="bg-brand-parchment text-brand-deepred mt-1 inline-block rotate-1 transform rounded-[2px] border-[1.6px] px-1.5 py-0.5 font-bold sm:mt-2 sm:rounded sm:border-[3.5px] sm:px-2">
                            up to SG$13,000 in Haidilao vouchers
                        </span>
                    </Trans>
                </p>
            </div>

            {/* Hero Central Visual with Comic Tape & Poster Frame */}
            <div className="relative mx-auto max-w-[335px] sm:max-w-5xl">
                {/* Adhesive tape decorations */}
                <div className="bg-brand-parchment/90 border-brand-border absolute -top-5 left-10 z-20 hidden h-7 w-24 -rotate-6 transform border-2 shadow-sm sm:block" />
                <div className="bg-brand-parchment/90 border-brand-border absolute -top-4 right-10 z-20 hidden h-7 w-24 border-2 shadow-sm sm:block" />
                {/* Poster Box */}
                <div className="bg-brand-cream border-brand-border relative overflow-hidden rounded-[8px] border shadow-[4px_4px_0_#1a1818] sm:rounded-3xl sm:border-[3.5px] sm:shadow-[12px_12px_0_#1a1818]">
                    <div className="relative overflow-hidden rounded-[7px] sm:rounded-2xl">
                        <Image
                            alt={t`Web3 Hotpot Giveaway - Haidilao Singapore Comic Art`}
                            className="h-auto w-full object-cover"
                            src="/images/hero-illustration.webp"
                            width={1968}
                            height={1108}
                            priority
                        />
                        {/* Countdown Boxes */}
                        <div className="absolute inset-x-0 top-4 flex justify-center sm:top-8 sm:px-4">
                            <div className="w-[220px] sm:w-full sm:max-w-2xl">
                                <CountdownTimer />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
});
