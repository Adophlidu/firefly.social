'use client';

import { useMounted } from '@dimensiondev/hooks/useMounted';

import { getTwitterFormat } from '#/helpers/formatTimestamp.js';
import { useLocale } from '#/hooks/useLocale.js';

export function TimestampFormatter({ time }: { time: string | number | Date | undefined }) {
    const isMounted = useMounted();
    const locale = useLocale();

    if (!isMounted || !time) return null;
    return <>{getTwitterFormat(time, locale)}</>;
}
