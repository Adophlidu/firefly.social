'use client';

import { useForkRef } from '@dimensiondev/hooks/useForkRef';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { type HTMLProps, memo, useEffect, useRef } from 'react';

export interface ElementAnchorProps extends HTMLProps<HTMLDivElement> {
    callback: (intersection: IntersectionObserverEntry | undefined) => void;
}

export const ElementAnchor = memo<ElementAnchorProps>(function ElementAnchor({ callback, children, ref, ...rest }) {
    // threshold 0 matches IntersectionObserver / react-use useIntersection defaults.
    // The package hook defaults to 1 (fully visible), which would break infinite-scroll anchors.
    const [observerRef, intersection] = useIntersectionObserver<HTMLDivElement>({
        rootMargin: '200px',
        threshold: 0,
    });
    const setRef = useForkRef(observerRef, ref);

    const callbackRef = useRef(callback);
    callbackRef.current = callback;
    useEffect(() => {
        if (!intersection?.isIntersecting) return;
        callbackRef.current(intersection);
    }, [intersection]);

    return (
        <div className="flex flex-row items-center justify-center pt-2" ref={setRef} {...rest}>
            {children}
        </div>
    );
});
