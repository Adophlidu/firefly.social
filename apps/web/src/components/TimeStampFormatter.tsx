'use client';

import { TimestampFormatter as UiTimestampFormatter } from '@dimensiondev/ui/TimestampFormatter';

import { useLocale } from '#/hooks/useLocale.js';

export function TimestampFormatter({ time }: { time: string | number | Date | undefined }) {
    const locale = useLocale();

    return <UiTimestampFormatter time={time} locale={locale} />;
}
