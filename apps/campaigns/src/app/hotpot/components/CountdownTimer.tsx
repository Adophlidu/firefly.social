'use client';

import { useTranslations } from 'next-intl';
import { memo, useEffect, useState } from 'react';

import { useHotpotData } from '#/app/hotpot/contexts/HotpotDataContext.js';

function pad(value: number) {
    return value < 10 ? `0${value}` : `${value}`;
}

function remainingUntil(endTimeMs: number) {
    const diff = Math.max(0, endTimeMs - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    return { days, hours, mins, secs };
}

export const CountdownTimer = memo(function CountdownTimer() {
    const t = useTranslations('countdown');
    const { activity } = useHotpotData();
    const endTimeMs = activity ? new Date(activity.end_time).getTime() : null;
    const [time, setTime] = useState(() =>
        endTimeMs ? remainingUntil(endTimeMs) : { days: 0, hours: 0, mins: 0, secs: 0 },
    );

    useEffect(() => {
        if (endTimeMs === null || Number.isNaN(endTimeMs)) return;

        setTime(remainingUntil(endTimeMs));
        const interval = setInterval(() => setTime(remainingUntil(endTimeMs)), 1000);
        return () => clearInterval(interval);
    }, [endTimeMs]);

    return (
        <div className="grid grid-cols-4 gap-[5px] sm:gap-4" id="countdown-timer">
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.days)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    {t('days')}
                </span>
            </div>
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.hours)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    {t('hours')}
                </span>
            </div>
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.mins)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    {t('mins')}
                </span>
            </div>
            <div className="bg-brand-cream border-brand-border rounded-[5px] border p-1.5 text-center shadow-[1.6px_1.6px_0_#1a1818] sm:rounded-2xl sm:border-[3.5px] sm:p-[19px] sm:shadow-[5px_5px_0_#1a1818]">
                <span className="font-chango text-brand-red block text-xs leading-[13px] sm:text-4xl sm:leading-normal">
                    {pad(time.secs)}
                </span>
                <span className="mt-px block font-mono text-[4px] leading-[5px] font-bold text-gray-700 uppercase sm:mt-1 sm:text-xs sm:leading-normal">
                    {t('secs')}
                </span>
            </div>
        </div>
    );
});
