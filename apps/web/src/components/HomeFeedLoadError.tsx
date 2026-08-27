'use client';

import { ErrorHandler } from '#/components/ErrorHandler.js';

const homeFeedLoadError = new Error('Failed to load the home feed.');

export function HomeFeedLoadError() {
    return (
        <ErrorHandler error={homeFeedLoadError} reset={() => window.location.reload()} className="h-auto min-h-80" />
    );
}
