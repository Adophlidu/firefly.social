'use client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

export default function SearchError({ error, retry }: { error: Error; retry: () => void }) {
    return <ErrorHandler error={error} reset={retry} />;
}
