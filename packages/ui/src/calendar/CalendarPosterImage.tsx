'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

import { LoadingIcon } from '#/LoadingIcon.js';

export interface CalendarPosterImageProps {
    src: string;
    /** Shown (60×60, centered) when `src` fails to load. The app resolves the theme-correct asset. */
    fallbackSrc?: string;
    className?: string;
}

/**
 * Event poster thumbnail with a load spinner and a broken-image fallback.
 * Presentational — the app passes a pre-resolved `fallbackSrc`.
 */
export const CalendarPosterImage = memo(function CalendarPosterImage({
    src,
    fallbackSrc,
    className,
}: CalendarPosterImageProps) {
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);

    return (
        <div
            className={cn(
                'bg-bg relative flex h-[156px] w-full items-center justify-center overflow-hidden rounded-lg',
                className,
            )}
        >
            {!failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    alt="poster"
                    src={src}
                    width={450}
                    height={150}
                    className="h-[156px] w-full object-cover"
                    onLoad={() => setLoaded(true)}
                    onError={() => setFailed(true)}
                />
            ) : fallbackSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fallbackSrc} width={60} height={60} alt="poster unavailable" />
            ) : null}
            {!loaded && !failed ? (
                <div className="text-main absolute left-1/2 top-1/2">
                    <LoadingIcon size="md" />
                </div>
            ) : null}
        </div>
    );
});
