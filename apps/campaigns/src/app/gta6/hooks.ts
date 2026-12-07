import { type RefObject, useEffect, useRef, useState } from 'react';
import { useMedia } from 'react-use';

export function useReducedMotion() {
    return useMedia('(prefers-reduced-motion: reduce)', false);
}

/** True once the element has scrolled into view, and from then on. */
export function useInViewOnce(ref: RefObject<HTMLElement | null>) {
    const [inView, setInView] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return;
                setInView(true);
                observer.disconnect();
            },
            { rootMargin: '0px 0px -8% 0px' },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref]);

    return inView;
}

const COUNT_UP_MS = 1100;

/** Counts up to `value` once `active`; jumps straight there when `instant` or for reduced-motion users. */
export function useCountUp(value: number, active: boolean, instant: boolean) {
    const skipAnimation = useReducedMotion() || instant;
    const [current, setCurrent] = useState(0);
    const currentRef = useRef(0);

    useEffect(() => {
        if (!active || skipAnimation) return;
        const from = currentRef.current;
        const startedAt = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const progress = Math.min(1, Math.max(0, (now - startedAt) / COUNT_UP_MS));
            currentRef.current = from + (value - from) * (1 - (1 - progress) ** 4);
            setCurrent(currentRef.current);
            if (progress < 1) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [active, skipAnimation, value]);

    return active && skipAnimation ? value : current;
}
