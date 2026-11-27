'use client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
    return <ErrorHandler error={error} reset={retry} />;
}
