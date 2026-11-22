'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { useCountdown } from '#/hooks/useCountdown.js';

interface CountdownProps {
    target: string | null;
    label: string;
    loading?: boolean;
}

function pad(value: number) {
    return String(value).padStart(2, '0');
}

export const Countdown = memo(function Countdown({ target, label, loading }: CountdownProps) {
    const t = useTranslations('cs2.hero');
    const parts = useCountdown(target);
    const units = [
        { value: parts.days, label: t('days') },
        { value: parts.hours, label: t('hours') },
        { value: parts.minutes, label: t('mins') },
        { value: parts.seconds, label: t('secs'), accent: true },
    ];

    return (
        <div className="flex flex-col items-center border border-[rgba(30,41,59,0.8)] bg-black/70 px-4 py-4 backdrop-blur-md sm:px-6">
            <div className="mb-3 flex items-center gap-2">
                <span aria-hidden className="cs2-live-dot bg-cs2-red size-2 rounded-full" />
                <span className="text-cs2-muted font-mono text-[11px] tracking-[0.1em] uppercase">{label}</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
                {units.map((unit) => (
                    <div
                        key={unit.label}
                        className={cn(
                            'flex min-w-14 flex-col items-center border bg-[rgba(20,21,26,0.9)] px-3 py-2 sm:min-w-16 sm:px-4',
                            unit.accent ? 'border-[rgba(230,16,29,0.6)]' : 'border-[rgba(51,65,85,0.8)]',
                        )}
                    >
                        <span
                            className={cn(
                                'font-display text-3xl leading-10 font-medium tabular-nums sm:text-4xl',
                                unit.accent ? 'text-cs2-red' : 'text-white',
                                loading ? 'animate-pulse opacity-40' : null,
                            )}
                        >
                            {/* Fixed-width cells: Oswald digits are proportional, so the box would resize every tick */}
                            {Array.from(loading ? '--' : pad(unit.value), (char, index) => (
                                <span key={index} className="inline-block w-[0.6em] text-center">
                                    {char}
                                </span>
                            ))}
                        </span>
                        <span
                            className={cn(
                                'font-mono text-[9px] font-bold uppercase',
                                unit.accent ? 'text-cs2-red' : 'text-cs2-muted',
                            )}
                        >
                            {unit.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
});
