'use client';

import { useMounted } from '@dimensiondev/hooks/useMounted';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { memo } from 'react';

import { useLocale } from '#/hooks/useLocale.js';

interface PredictionTimeProps {
    timestamp: number;
}

export const PredictionTime = memo<PredictionTimeProps>(function PredictionTime({ timestamp }) {
    const isMounted = useMounted();
    const locale = useLocale();

    if (!isMounted) return null;

    return <>{formatRelativeTime(timestamp, { locale })}</>;
});
