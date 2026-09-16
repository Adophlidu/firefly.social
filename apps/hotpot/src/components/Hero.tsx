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
        <section className="space-y-8 sm:space-y-16" data-purpose="hero-banner">
            {/* Big Expressive Comic Title */}
            <div className="mx-auto max-w-3xl space-y-4 text-center">
                <div className="bg-brand-yellow text-brand-border comic-border-thick shadow-comic-sm font-bungee mb-8 inline-flex -rotate-1 transform items-center gap-2 rounded-full px-4 py-1.5 text-xs tracking-wider uppercase">
                    <span>
                        🌶️ <Trans>TOKEN2049 SINGAPORE EXCLUSIVE EVENT</Trans>
                    </span>
                </div>
                <h1 className="font-rise text-brand-cream comic-stroke text-5xl leading-[0.9] tracking-wide uppercase sm:text-7xl md:text-[90px]">
                    WEB3 HOTPOT
                    <br />
                    <span className="text-brand-yellow">GIVEAWAY!</span>
                </h1>
                <p className="text-brand-cream/95 font-fredoka mx-auto max-w-2xl text-base leading-snug font-semibold drop-shadow-md sm:text-xl">
                    <Trans>
                        During Token2049 Singapore, complete simple social quests for a chance to win{' '}
                        <span className="bg-brand-parchment text-brand-deepred comic-border-thick mt-2 inline-block rotate-1 transform rounded px-2 py-0.5 font-bold">
                            up to SG$13,000 in Haidilao vouchers
                        </span>
                    </Trans>
                </p>
            </div>

            {/* Hero Central Visual with Comic Tape & Poster Frame */}
            <div className="relative mx-auto max-w-5xl">
                {/* Adhesive tape decorations */}
                <div className="bg-brand-parchment/90 border-brand-border absolute -top-5 left-10 z-20 h-7 w-24 -rotate-6 transform border-2 shadow-sm" />
                <div className="bg-brand-parchment/90 border-brand-border absolute -top-4 right-10 z-20 h-7 w-24 border-2 shadow-sm" />
                {/* Poster Box */}
                <div className="bg-brand-cream comic-border-thick shadow-comic-xl relative overflow-hidden rounded-3xl">
                    <div className="relative overflow-hidden rounded-2xl">
                        <Image
                            alt={t`Web3 Hotpot Giveaway - Haidilao Singapore Comic Art`}
                            className="h-auto w-full object-cover"
                            src="/images/hero-illustration.webp"
                            width={1968}
                            height={1108}
                            priority
                        />
                        {/* Countdown Boxes */}
                        <div className="absolute inset-x-0 top-4 flex justify-center px-4 sm:top-8">
                            <div className="w-full max-w-2xl">
                                <CountdownTimer />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
});
