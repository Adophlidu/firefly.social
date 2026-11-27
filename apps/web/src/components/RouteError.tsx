'use client';

import {
    ExceptionId,
    isChunkErrorReloadExhausted,
    isChunkLoadError,
    isFlightStreamError,
    reloadOnceForChunkError,
} from '@dimensiondev/exception-tracker';
import { useReportErrorOnce } from '@dimensiondev/exception-tracker/client';
import { useEffect } from 'react';

import { ErrorHandler } from '#/components/ErrorHandler.js';
import { usePathname } from '#/esm/navigation.js';

interface Props {
    error: Error;
    retry: () => void;
}

/** The segment error boundary shared by the (normal), (wide) and (perps) shells. */
export function RouteError({ error, retry }: Props) {
    const pathname = usePathname();
    const isChunk = isChunkLoadError(error);
    const isFlight = isFlightStreamError(error);

    useReportErrorOnce(error, {
        exceptionId: isChunk
            ? ExceptionId.CHUNK_LOAD_ERROR
            : isFlight
              ? ExceptionId.FLIGHT_STREAM_ERROR
              : ExceptionId.UI_CRASH,
        tags: { handler: 'error.tsx', pathname: pathname ?? '' },
    });

    // Transient chunk-load failures reach this boundary when a lazy chunk fails
    // to load; truncated RSC streams (React #412, vercel/next.js#97337) reach it
    // when a client navigation consumes a partial Flight payload. Reload once
    // per failure cycle instead of rendering a crash page that Google's renderer
    // would index as a soft 404.
    useEffect(() => {
        if (isChunk || isFlight) reloadOnceForChunkError(error);
    }, [isChunk, isFlight, error]);

    if ((isChunk || isFlight) && !isChunkErrorReloadExhausted(error)) {
        // Reload is pending. Render a minimal, indexable fallback — never the crash UI.
        return (
            <div className="flex h-screen flex-col items-center justify-center">
                <span className="text-lg font-bold">Firefly</span>
            </div>
        );
    }

    // Either a non-chunk crash, or a chunk error whose one-shot reload already
    // ran and didn't fix it — give the user a real recovery action instead of
    // leaving them stuck on the placeholder above forever.
    return <ErrorHandler error={error} reset={retry} />;
}
