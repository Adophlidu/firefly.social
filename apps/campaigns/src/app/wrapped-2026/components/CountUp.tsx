'use client';

import { memo, useEffect, useRef } from 'react';

const DURATION_MS = 1_200;

function formatNumber(value: number, decimals: number) {
    return value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

interface Props {
    value: number;
    /** Counts from zero each time this turns true. */
    active: boolean;
    decimals?: number;
    /** Kept against the last digit while the number is still short. */
    suffix?: string;
    /** Milliseconds to wait, so the number starts after its box has come in. */
    delay?: number;
}

/**
 * A number that counts up when its page opens. The final value is in the HTML, keeps the width
 * reserved and is what a screen reader reads; only the visible copy changes.
 */
export const CountUp = memo(function CountUp({ value, active, decimals = 0, suffix = '', delay = 250 }: Props) {
    const ref = useRef<HTMLSpanElement>(null);
    const text = formatNumber(value, decimals) + suffix;

    useEffect(() => {
        const node = ref.current;
        if (!node || !active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let frame = 0;
        const start = performance.now() + delay;
        const tick = (now: number) => {
            const progress = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
            node.textContent = formatNumber(value * (1 - (1 - progress) ** 4), decimals) + suffix;
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        node.textContent = formatNumber(0, decimals) + suffix;
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            node.textContent = text;
        };
    }, [active, value, decimals, suffix, delay, text]);

    return (
        <span className="count-up">
            <span className="count-up-size">{text}</span>
            <span ref={ref} className="count-up-live" aria-hidden>
                {text}
            </span>
        </span>
    );
});
