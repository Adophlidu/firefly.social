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
        <div className="grid grid-cols-4 gap-[5px] sm:gap-4" id="countdown-timer">
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.days)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    <Trans>DAYS</Trans>
                </span>
            </div>
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.hours)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    <Trans>HOURS</Trans>
                </span>
            </div>
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.mins)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    <Trans>MINS</Trans>
                </span>
            </div>
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.secs)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    <Trans>SECS</Trans>
                </span>
            </div>
        </div>
    );
});
