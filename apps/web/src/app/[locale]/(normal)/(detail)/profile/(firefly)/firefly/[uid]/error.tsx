'use client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

// Keeps the profile header and tabs (rendered by the layout) when a tab's content fails outside a section boundary.
export default function Error({ error, retry }: { error: Error; retry: () => void }) {
    return <ErrorHandler className="h-auto min-h-[320px] flex-1" error={error} reset={retry} />;
}
