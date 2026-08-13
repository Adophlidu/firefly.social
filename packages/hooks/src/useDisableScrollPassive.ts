import { useEffect, useState } from 'react';

export function useDisableScrollPassive() {
    const [ref, setRef] = useState<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!ref) return;
        const stop = (event: TouchEvent) => {
            event.stopPropagation();
            event.preventDefault();
        };
        ref.addEventListener('touchmove', stop, { passive: false });

        return () => {
            ref.removeEventListener('touchmove', stop);
        };
    }, [ref]);

    return {
        ref,
        setRef,
    };
}
