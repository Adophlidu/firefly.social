'use client';

import '#/styles/gta6.css';

import { Agent } from '@dimensiondev/enums';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useEffect } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { Gta6Background } from '#/components/Gta6Event/Gta6Background.js';
import { Gta6Hero } from '#/components/Gta6Event/Gta6Hero.js';
import { Gta6Markets } from '#/components/Gta6Event/Gta6Markets.js';
import { Gta6Rules } from '#/components/Gta6Event/Gta6Rules.js';
import { Gta6Ticker } from '#/components/Gta6Event/Gta6Ticker.js';
import { gta6Chivo, gta6Outfit } from '#/fonts/gta6.js';
import type { ActivityPeriod } from '#/helpers/resolveActivityPeriod.js';
import { useComeBack } from '#/hooks/useComeback.js';

/**
 * Route-mounted fullscreen overlay for /event/gta6, in the same shell as the
 * iframe campaign pages (close bar on desktop, rounded sheet below), but with
 * the campaign rendered natively.
 */
export const Gta6EventModal = memo(function Gta6EventModal({ period }: { period: ActivityPeriod }) {
    const onClose = useComeBack();
    const inApp = useAgent() === Agent.FireflyApp;

    useEffect(() => {
        document.documentElement.classList.add('no-scrollbar');
        return () => {
            document.documentElement.classList.remove('no-scrollbar');
        };
    }, []);

    return (
        <div className="fixed inset-0 z-modal flex flex-col bg-black/50 backdrop-blur-sm">
            <div className={cn('hidden h-10 shrink-0 items-center justify-end', { 'md:flex': !inApp })}>
                <CloseButton
                    className="mr-2 cursor-pointer hover:opacity-80"
                    IconProps={{ className: 'text-white' }}
                    size="lg"
                    onClick={onClose}
                />
            </div>
            <div
                className={cn(
                    'gta6 relative flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-[#120e24] font-gta6Body',
                    { 'md:rounded-t-[32px]': !inApp },
                    gta6Chivo.variable,
                    gta6Outfit.variable,
                )}
            >
                <Gta6Background />
                {inApp ? null : (
                    <CloseButton
                        className="fixed right-3 top-3 z-10 cursor-pointer rounded-full bg-black/40 backdrop-blur md:hidden"
                        IconProps={{ className: 'text-white' }}
                        size="md"
                        onClick={onClose}
                    />
                )}
                <div className="relative mx-auto flex w-full max-w-[1280px] flex-col gap-12 px-6 py-10 max-md:gap-8 max-md:px-4 max-md:py-6">
                    <div className="flex w-full flex-col gap-4">
                        <Gta6Hero period={period} />
                        <Gta6Ticker />
                    </div>
                    <Gta6Rules endTime={period.endTime} />
                    <Gta6Markets />
                </div>
            </div>
        </div>
    );
});
