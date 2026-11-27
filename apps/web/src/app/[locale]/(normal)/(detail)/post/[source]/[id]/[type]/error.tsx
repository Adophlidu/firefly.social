'use client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function Error({ error, retry }: { error: Error; retry: () => void }) {
    return <ErrorHandler error={error} reset={retry} className="h-auto flex-1" />;
}
