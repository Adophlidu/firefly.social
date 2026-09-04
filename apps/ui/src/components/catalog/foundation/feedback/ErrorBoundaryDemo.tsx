'use client';

import { ErrorBoundary } from '@dimensiondev/ui/ErrorBoundary';
import { memo, useState } from 'react';

function Bomb(): never {
    throw new Error('Demo crash — click Retry to recover.');
}

export const ErrorBoundaryDemo = memo(function ErrorBoundaryDemo() {
    const [armed, setArmed] = useState(false);
    return (
        <ErrorBoundary
            disableAutoReport
            renderCrash={({ error, onRetry }) => (
                <div className="rounded-2xl border border-fail/50 p-4 text-fail">
                    <p className="mb-2 text-sm font-medium">
                        {error.type}: {error.message}
                    </p>
                    <button
                        type="button"
                        className="rounded-full border border-fail px-3 py-1 text-xs"
                        onClick={() => {
                            setArmed(false);
                            onRetry();
                        }}
                    >
                        Retry
                    </button>
                </div>
            )}
        >
            {armed ? (
                <Bomb />
            ) : (
                <button
                    type="button"
                    className="rounded-full border border-secondaryLine px-3 py-1 text-sm text-main"
                    onClick={() => setArmed(true)}
                >
                    Crash it
                </button>
            )}
        </ErrorBoundary>
    );
});
