'use client';

import { Locale } from '@dimensiondev/enums';
import { TimestampFormatter } from '@dimensiondev/ui/TimestampFormatter';
import { useState } from 'react';

const LOCALES = [
    [Locale.en, 'en'],
    [Locale.es, 'es'],
    [Locale.ja, 'ja'],
    [Locale.ko, 'ko'],
    [Locale.zhHans, 'zh-Hans'],
    [Locale.zhHant, 'zh-Hant'],
] as const;

export function TimestampFormatterDemo() {
    const [fiveMinutesAgo] = useState(() => Date.now() - 5 * 60 * 1000);

    return (
        <div className="flex flex-col gap-1">
            {LOCALES.map(([locale, label]) => (
                <div key={locale} className="flex items-center gap-2">
                    <span className="w-16 text-sm text-third">{label}</span>
                    <TimestampFormatter time={fiveMinutesAgo} locale={locale} />
                </div>
            ))}
        </div>
    );
}
