'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useLayoutEffect, useRef, useState } from 'react';

interface PackInfoProps {
    description: string | null | undefined;
    className?: string;
}

/** The pack description, clamped to 6 lines with a Show more / Show less toggle when it overflows. */
export const PackInfo = memo(function PackInfo({ description, className }: PackInfoProps) {
    const textRef = useRef<HTMLParagraphElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [overflows, setOverflows] = useState(false);

    useLayoutEffect(() => {
        const node = textRef.current;
        // Measure only while clamped; once expanded the toggle must stay to collapse again.
        if (!node || expanded) return;

        const measure = () => setOverflows(node.scrollHeight > node.clientHeight + 1);
        measure();

        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, [description, expanded]);

    const text = description?.trim();
    if (!text) return null;

    return (
        <section className={cn('flex flex-col gap-2', className)}>
            <h2 className="text-xs font-semibold leading-4 text-third">
                <Trans>Pack info</Trans>
            </h2>
            <p
                ref={textRef}
                className={cn(
                    'whitespace-pre-line break-words text-xs font-medium leading-4 text-main',
                    expanded ? '' : 'line-clamp-6',
                )}
            >
                {text}
            </p>
            {overflows ? (
                <button
                    type="button"
                    aria-expanded={expanded}
                    className="self-start text-xs font-medium leading-4 text-main underline outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                    onClick={() => setExpanded((value) => !value)}
                >
                    {expanded ? <Trans>Show less</Trans> : <Trans>Show more</Trans>}
                </button>
            ) : null}
        </section>
    );
});
