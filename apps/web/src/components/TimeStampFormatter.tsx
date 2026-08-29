'use client';

import { useMounted } from '@dimensiondev/hooks/useMounted';

import { getTwitterFormat } from '#/helpers/formatTimestamp.js';
import { useLocale } from '#/hooks/useLocale.js';

export function TimestampFormatter({ time }: { time: string | number | Date | undefined }) {
    const isMounted = useMounted();
    const locale = useLocale();

    // Relative timestamps call `new Date()`. Cache Components treats that as
    // uncached IO and fails prerender of feed routes such as /world-cup-feed.
    if (!isMounted || !time) return null;
    return <>{getTwitterFormat(time, locale)}</>;
}
