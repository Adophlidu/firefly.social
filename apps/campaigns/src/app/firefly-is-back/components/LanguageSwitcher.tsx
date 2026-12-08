'use client';

import type { Locale } from '@dimensiondev/campaign/i18n/locale';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { useRouter } from 'next/navigation.js';
import { useLocale } from 'next-intl';
import { memo } from 'react';

import { NOTICE_LOCALE_COOKIE } from '#/app/firefly-is-back/locale.js';

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// Language names are shown in their own script and intentionally not translated.
const LOCALE_LABELS: Record<Locale, string> = {
    en: 'English',
    'zh-Hans': '简体中文',
    'zh-Hant': '繁體中文',
};

export const LanguageSwitcher = memo(function LanguageSwitcher() {
    const locale = useLocale();
    const router = useRouter();

    const switchLocale = (next: string) => {
        document.cookie = `${NOTICE_LOCALE_COOKIE}=${next};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};samesite=lax`;
        // The layout reads the cookie and sends the new messages.
        router.refresh();
    };

    return (
        <div className="relative shrink-0 self-end sm:self-auto">
            <select
                aria-label="Language"
                className="border-line text-ink h-10 cursor-pointer appearance-none rounded-full border bg-white pr-9 pl-4 text-sm font-semibold"
                onChange={(event) => switchLocale(event.target.value)}
                value={locale}
            >
                {Object.entries(LOCALE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>
            <ChevronDownIcon
                aria-hidden
                className="text-ink pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
            />
        </div>
    );
});
