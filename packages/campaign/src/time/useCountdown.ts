import { useMounted } from '@dimensiondev/hooks/useMounted';
import { useEffect, useState } from 'react';

export interface CountdownParts {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isFinished: boolean;
}

export function diffToParts(targetMs: number, nowMs: number): CountdownParts {
    const diff = Math.max(0, targetMs - nowMs);
    const seconds = Math.floor((diff / 1000) % 60);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    return { days, hours, minutes, seconds, isFinished: diff === 0 };
}

/** Days/hours/minutes/seconds left until `target`, ticking every second; all zero until hydrated. */
export function useCountdown(target: string | Date | null | undefined): CountdownParts {
    const targetMs = target ? new Date(target).getTime() : 0;
    const mounted = useMounted();
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!targetMs) return;
        const id = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [targetMs]);

    if (!targetMs || !mounted) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, isFinished: !targetMs };
    }

    return diffToParts(targetMs, now);
}
