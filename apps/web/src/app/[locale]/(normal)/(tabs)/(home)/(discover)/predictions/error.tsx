'use client';

import { classifyError, ExceptionId } from '@dimensiondev/exception-tracker';
import { useReportErrorOnce } from '@dimensiondev/exception-tracker/client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function Error({ error, retry }: { error: Error; retry: () => void }) {
    useReportErrorOnce(error, {
        exceptionId: classifyError(error, ExceptionId.UI_CRASH),
        tags: { handler: '/predictions/error.tsx' },
    });

    return <ErrorHandler error={error} reset={retry} className="h-auto min-h-80" />;
}
