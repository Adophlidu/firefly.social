'use client';

import { ExceptionId, isChunkLoadError } from '@dimensiondev/exception-tracker';
import { useReportErrorOnce } from '@dimensiondev/exception-tracker/client';
import { AllPageableQueriesFailedError } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function Error({ error, retry }: { error: Error; retry: () => void }) {
    useReportErrorOnce(error, {
        exceptionId: isChunkLoadError(error) ? ExceptionId.CHUNK_LOAD_ERROR : ExceptionId.UI_CRASH,
        tags: {
            handler: '/following/activities/error.tsx',
            ...(error instanceof AllPageableQueriesFailedError
                ? {
                      causes: error.failures
                          .map((failure) => `${failure.key}: ${failure.error.name}: ${failure.error.message}`)
                          .join(' | ')
                          .slice(0, 500),
                  }
                : {}),
        },
    });

    return <ErrorHandler error={error} reset={retry} className="h-auto min-h-80" />;
}
