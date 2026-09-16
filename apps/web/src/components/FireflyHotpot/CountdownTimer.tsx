'use client';

import { useEffect, useState } from 'react';

const INITIAL_TIME = { days: 6, hours: 23, mins: 59, secs: 59 };

function pad(value: number) {
    return value < 10 ? `0${value}` : `${value}`;
}

export function CountdownTimer() {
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
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 min-[640px]:grid-cols-4 min-[640px]:gap-4">
            <div className="rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-3 text-center shadow-hotpotComic min-[640px]:p-4">
                <span className="block font-hotpotChango text-2xl text-hotpot-red min-[640px]:text-4xl">
                    {pad(time.days)}
                </span>
                <span className="mt-1 block font-hotpotMono text-xs font-bold uppercase text-gray-700">DAYS (天)</span>
            </div>
            <div className="rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-3 text-center shadow-hotpotComic min-[640px]:p-4">
                <span className="block font-hotpotChango text-2xl text-hotpot-red min-[640px]:text-4xl">
                    {pad(time.hours)}
                </span>
                <span className="mt-1 block font-hotpotMono text-xs font-bold uppercase text-gray-700">
                    HOURS (小时)
                </span>
            </div>
            <div className="rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-3 text-center shadow-hotpotComic min-[640px]:p-4">
                <span className="block font-hotpotChango text-2xl text-hotpot-red min-[640px]:text-4xl">
                    {pad(time.mins)}
                </span>
                <span className="mt-1 block font-hotpotMono text-xs font-bold uppercase text-gray-700">MINS (分)</span>
            </div>
            <div className="rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-3 text-center shadow-hotpotComic min-[640px]:p-4">
                <span className="block font-hotpotChango text-2xl text-hotpot-red min-[640px]:text-4xl">
                    {pad(time.secs)}
                </span>
                <span className="mt-1 block font-hotpotMono text-xs font-bold uppercase text-gray-700">SECS (秒)</span>
            </div>
        </div>
    );
}
