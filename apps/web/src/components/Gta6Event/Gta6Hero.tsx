'use client';

import { Trans } from '@lingui/react/macro';
import { type CSSProperties, memo, type PointerEvent, useCallback } from 'react';

import { Gta6Countdown } from '#/components/Gta6Event/Gta6Countdown.js';
import { Image } from '#/esm/Image.js';
import type { ActivityPeriod } from '#/helpers/resolveActivityPeriod.js';

function delay(ms: number) {
    return { '--gta6-delay': `${ms}ms` } as CSSProperties;
}

export const Gta6Hero = memo(function Gta6Hero({ period }: { period: ActivityPeriod }) {
    // The spotlight follows the cursor through CSS variables, so moving the mouse never re-renders the hero.
    const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== 'mouse') return;
        const section = event.currentTarget;
        const rect = section.getBoundingClientRect();
        section.style.setProperty('--gta6-spot-x', `${event.clientX - rect.left}px`);
        section.style.setProperty('--gta6-spot-y', `${event.clientY - rect.top}px`);
        section.dataset.spotlight = 'on';
    }, []);

    const onPointerLeave = useCallback((event: PointerEvent<HTMLElement>) => {
        delete event.currentTarget.dataset.spotlight;
    }, []);

    return (
        <section
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
            className="gta6-rise-in relative flex min-h-[340px] w-full items-center overflow-hidden rounded-[28px] border border-[#3f3266] bg-[#1d1636] py-[27.75px] shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] max-md:min-h-[260px]"
        >
            <div aria-hidden className="pointer-events-none absolute inset-0">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'linear-gradient(90deg, #1d1636 0%, rgba(29, 22, 54, 0.9) 55%, rgba(29, 22, 54, 0.2) 100%)',
                    }}
                />
                <div className="absolute inset-0 overflow-hidden opacity-20">
                    <Image
                        src="/image/gta6/hero.jpg"
                        alt=""
                        fill
                        priority
                        sizes="(min-width: 1280px) 1232px, 100vw"
                        className="gta6-artwork object-cover object-[50%_43%] max-md:object-[50%_72%]"
                    />
                </div>
                {/* Same artwork at full strength, visible only inside the circle under the cursor. */}
                <div className="gta6-spotlight absolute inset-0 overflow-hidden">
                    <Image
                        src="/image/gta6/hero.jpg"
                        alt=""
                        fill
                        sizes="(min-width: 1280px) 1232px, 100vw"
                        className="gta6-artwork object-cover object-[50%_43%] max-md:object-[50%_72%]"
                    />
                </div>
                <div className="gta6-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.07)] to-transparent" />
            </div>

            <div className="relative flex max-w-[672px] flex-col gap-4 p-12 max-md:p-6">
                <h1
                    className="gta6-rise-in font-gta6Chivo text-[48px] font-black leading-[56px] tracking-[-1px] text-white drop-shadow-[0px_4px_3px_rgba(0,0,0,0.07)] max-md:text-[32px] max-md:leading-[38px] min-[1024px]:whitespace-nowrap"
                    style={delay(120)}
                >
                    <span className="block">GTA 6 x Polymarket</span>
                    <span className="block">
                        <Trans>Mission: Back to Vice City</Trans>
                    </span>
                </h1>
                <p
                    className="gta6-rise-in text-[18px] font-medium leading-[29.25px] text-[#e2e8f0] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] max-md:text-[15px] max-md:leading-6 min-[1024px]:whitespace-nowrap"
                    style={delay(240)}
                >
                    <Trans>Trade GTA 6 markets on Firefly for three ways to win a US PSN/Xbox gift card or USDC!</Trans>
                </p>
                <Gta6Countdown period={period} className="gta6-rise-in pt-2 min-[1024px]:hidden" />
            </div>

            {/* Bottom-right of the banner on desktop; under the copy once the banner gets narrow. */}
            <Gta6Countdown period={period} className="gta6-rise-in absolute bottom-10 right-12 max-[1023px]:hidden" />

            <div aria-hidden className="gta6-strip absolute inset-x-0 top-0 h-1" />
        </section>
    );
});
