'use client';

import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

const INITIAL_TIME = { days: 6, hours: 23, mins: 59, secs: 59 };

function pad(value: number) {
    return value < 10 ? `0${value}` : `${value}`;
}

export const CountdownTimer = memo(function CountdownTimer() {
    const [time, setTime] = useState(INITIAL_TIME);

    useEffect(() => {
        const interval = setInterval(() => {
            setTime((prev) => {
                let { days, hours, mins, secs } = prev;

                if (secs > 0) {
                    secs -= 1;
                } else {
                    secs = 59;
                    if (mins > 0) {
                        mins -= 1;
                    } else {
                        mins = 59;
                        if (hours > 0) {
                            hours -= 1;
                        } else {
                            hours = 23;
                            if (days > 0) days -= 1;
                        }
                    }
                }

                return { days, hours, mins, secs };
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="grid grid-cols-4 gap-2 sm:gap-4" id="countdown-timer">
            <div className="bg-brand-cream comic-border-thick shadow-comic rounded-2xl px-2 py-2.5 text-center sm:p-[19px]">
                <span className="font-chango text-brand-red block text-xl sm:text-4xl">{pad(time.days)}</span>
                <span className="mt-1 block font-mono text-[9px] font-bold text-gray-700 uppercase sm:text-xs">
                    <Trans>DAYS</Trans>
                </span>
            </div>
            <div className="bg-brand-cream comic-border-thick shadow-comic rounded-2xl px-2 py-2.5 text-center sm:p-[19px]">
                <span className="font-chango text-brand-red block text-xl sm:text-4xl">{pad(time.hours)}</span>
                <span className="mt-1 block font-mono text-[9px] font-bold text-gray-700 uppercase sm:text-xs">
                    <Trans>HOURS</Trans>
                </span>
            </div>
            <div className="bg-brand-cream comic-border-thick shadow-comic rounded-2xl px-2 py-2.5 text-center sm:p-[19px]">
                <span className="font-chango text-brand-red block text-xl sm:text-4xl">{pad(time.mins)}</span>
                <span className="mt-1 block font-mono text-[9px] font-bold text-gray-700 uppercase sm:text-xs">
                    <Trans>MINS</Trans>
                </span>
            </div>
            <div className="bg-brand-cream comic-border-thick shadow-comic rounded-2xl px-2 py-2.5 text-center sm:p-[19px]">
                <span className="font-chango text-brand-red block text-xl sm:text-4xl">{pad(time.secs)}</span>
                <span className="mt-1 block font-mono text-[9px] font-bold text-gray-700 uppercase sm:text-xs">
                    <Trans>SECS</Trans>
                </span>
            </div>
        </div>
    );
});
