'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useState } from 'react';

import type { ActivityPeriod } from '#/app/gta6/helpers/resolveActivityPeriod.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Milliseconds left until the event ends, or null outside the event window.
 * Undefined before mount so SSR and hydration agree.
 */
function useRemaining({ startTime, endTime }: ActivityPeriod) {
    const [remaining, setRemaining] = useState<number | null>();

    useEffect(() => {
        const update = () => {
            const now = Date.now();
            setRemaining(now >= startTime && now < endTime ? endTime - now : null);
        };
        update();
        const timer = setInterval(update, SECOND);
        return () => clearInterval(timer);
    }, [startTime, endTime]);

    return remaining;
}

function Unit({ value, label }: { value: number | undefined; label: string }) {
    return (
        <div className="flex w-[58px] flex-col items-center gap-0.5 rounded-[12px] border border-[#3f3266] bg-[rgba(18,14,36,0.72)] py-2 backdrop-blur-xs max-md:w-[52px]">
            {/* Re-keyed on change so each new value ticks in. */}
            <span
                key={value}
                className="gta6-tick font-outfit text-[26px] leading-[30px] font-bold text-white tabular-nums max-md:text-[22px] max-md:leading-[26px]"
            >
                {value === undefined ? '--' : String(value).padStart(2, '0')}
            </span>
            <span className="font-outfit text-[10px] leading-3 font-semibold tracking-[0.8px] text-[#94a3b8] uppercase">
                {label}
            </span>
        </div>
    );
}

function Separator() {
    return <span className="gta6-colon font-outfit pb-3 text-[22px] leading-none font-bold text-[#ff2a85]">:</span>;
}

interface Props {
    period: ActivityPeriod;
    className?: string;
}

export const Countdown = memo(function Countdown({ period, className }: Props) {
    const t = useTranslations('countdown');
    const remaining = useRemaining(period);

    // Only shown while the event is running.
    if (remaining === null) return null;

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            <span className="font-outfit flex items-center gap-1.5 text-[11px] leading-4 font-bold tracking-[1.2px] text-[#ffd23f] uppercase">
                <span className="gta6-live-dot relative size-1.5 rounded-full bg-current" />
                {t('endsIn')}
            </span>
            <div className="flex items-center gap-1.5">
                <Unit value={remaining === undefined ? undefined : Math.floor(remaining / DAY)} label={t('days')} />
                <Separator />
                <Unit
                    value={remaining === undefined ? undefined : Math.floor((remaining % DAY) / HOUR)}
                    label={t('hours')}
                />
                <Separator />
                <Unit
                    value={remaining === undefined ? undefined : Math.floor((remaining % HOUR) / MINUTE)}
                    label={t('minutes')}
                />
                <Separator />
                <Unit
                    value={remaining === undefined ? undefined : Math.floor((remaining % MINUTE) / SECOND)}
                    label={t('seconds')}
                />
            </div>
        </div>
    );
});
