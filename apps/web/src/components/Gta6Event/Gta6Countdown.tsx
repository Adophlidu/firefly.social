'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useState } from 'react';

import type { ActivityPeriod } from '#/helpers/resolveActivityPeriod.js';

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

function Unit({ value, label }: { value: number | undefined; label: ReactNode }) {
    return (
        <div className="flex w-[58px] flex-col items-center gap-0.5 rounded-[12px] border border-[#3f3266] bg-[rgba(18,14,36,0.72)] py-2 backdrop-blur-sm max-md:w-[52px]">
            {/* Re-keyed on change so each new value ticks in. */}
            <span
                key={value}
                className="gta6-tick font-gta6Outfit text-[26px] font-bold tabular-nums leading-[30px] text-white max-md:text-[22px] max-md:leading-[26px]"
            >
                {value === undefined ? '--' : String(value).padStart(2, '0')}
            </span>
            <span className="font-gta6Outfit text-[10px] font-semibold uppercase leading-3 tracking-[0.8px] text-[#94a3b8]">
                {label}
            </span>
        </div>
    );
}

function Separator() {
    return <span className="gta6-colon pb-3 font-gta6Outfit text-[22px] font-bold leading-none text-[#ff2a85]">:</span>;
}

interface Props {
    period: ActivityPeriod;
    className?: string;
}

export const Gta6Countdown = memo(function Gta6Countdown({ period, className }: Props) {
    const remaining = useRemaining(period);

    // Only shown while the event is running.
    if (remaining === null) return null;

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            <span className="flex items-center gap-1.5 font-gta6Outfit text-[11px] font-bold uppercase leading-4 tracking-[1.2px] text-[#ffd23f]">
                <span className="gta6-live-dot relative size-1.5 rounded-full bg-current" />
                <Trans>Ends in</Trans>
            </span>
            <div className="flex items-center gap-1.5">
                <Unit
                    value={remaining === undefined ? undefined : Math.floor(remaining / DAY)}
                    label={<Trans>Days</Trans>}
                />
                <Separator />
                <Unit
                    value={remaining === undefined ? undefined : Math.floor((remaining % DAY) / HOUR)}
                    label={<Trans>Hrs</Trans>}
                />
                <Separator />
                <Unit
                    value={remaining === undefined ? undefined : Math.floor((remaining % HOUR) / MINUTE)}
                    label={<Trans>Min</Trans>}
                />
                <Separator />
                <Unit
                    value={remaining === undefined ? undefined : Math.floor((remaining % MINUTE) / SECOND)}
                    label={<Trans>Sec</Trans>}
                />
            </div>
        </div>
    );
});
