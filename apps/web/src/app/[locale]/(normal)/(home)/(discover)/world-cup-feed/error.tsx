'use client';

import { ExceptionId, isChunkLoadError } from '@dimensiondev/exception-tracker';
import { useReportErrorOnce } from '@dimensiondev/exception-tracker/client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function Error({ error, retry }: { error: Error; retry: () => void }) {
    useReportErrorOnce(error, {
        exceptionId: isChunkLoadError(error) ? ExceptionId.CHUNK_LOAD_ERROR : ExceptionId.UI_CRASH,
        tags: { handler: '/world-cup-feed/error.tsx' },
    });

    return <ErrorHandler error={error} reset={retry} className="h-auto min-h-80" />;
}
