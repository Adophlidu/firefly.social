'use client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function Error({ error, retry }: { error: Error; retry: () => void }) {
    return <ErrorHandler className="h-auto w-full" error={error} reset={retry} />;
}
