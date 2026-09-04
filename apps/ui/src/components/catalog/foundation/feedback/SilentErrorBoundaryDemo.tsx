'use client';

import { SilentErrorBoundary } from '@dimensiondev/ui/SilentErrorBoundary';
import { memo, useState } from 'react';

function Bomb(): never {
    throw new Error('Demo crash — swallowed silently, nothing renders here.');
}

export const SilentErrorBoundaryDemo = memo(function SilentErrorBoundaryDemo() {
    const [armed, setArmed] = useState(false);
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                className="rounded-full border border-secondaryLine px-3 py-1 text-sm text-main"
                onClick={() => setArmed(true)}
            >
                Crash it
            </button>
            <div className="rounded-2xl border border-dashed border-secondaryLine p-4 text-xs text-second">
                <SilentErrorBoundary disableAutoReport>{armed ? <Bomb /> : 'renders here'}</SilentErrorBoundary>
            </div>
        </div>
    );
});
