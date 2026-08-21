'use client';

import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import type { ThinkingActivity } from '#/lib/turnActivity.js';

const LONG_WAIT_S = 8;

function useElapsedSeconds(resetKey: string): number {
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        setElapsed(0);
        const startedAt = Date.now();
        const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
        return () => clearInterval(timer);
    }, [resetKey]);

    return elapsed;
}

export const ThinkingStatusLabel = memo(function ThinkingStatusLabel({ activity }: { activity: ThinkingActivity }) {
    const elapsed = useElapsedSeconds(activity.kind);
    const waited = elapsed >= LONG_WAIT_S;

    return waited ? <Trans>Still thinking…</Trans> : <Trans>Thinking…</Trans>;
});
