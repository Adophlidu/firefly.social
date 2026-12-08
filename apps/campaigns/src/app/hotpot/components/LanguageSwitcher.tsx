'use client';

import { Locale } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { useRouter } from 'next/navigation.js';
import { useLocale } from 'next-intl';
import { memo } from 'react';

import { HOTPOT_LOCALE_COOKIE } from '#/app/hotpot/locale.js';

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// Language names are shown in their own script and intentionally not translated.
const LOCALE_LABELS: Record<Locale, string> = {
    [Locale.en]: 'English',
    [Locale.es]: 'Español',
    [Locale.ja]: '日本語',
    [Locale.ko]: '한국어',
    [Locale.zhHans]: '简体中文',
    [Locale.zhHant]: '繁體中文',
};

export const LanguageSwitcher = memo(function LanguageSwitcher() {
    const locale = useLocale();
    const router = useRouter();

    const switchLocale = (next: string) => {
        document.cookie = `${HOTPOT_LOCALE_COOKIE}=${next};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};samesite=lax`;
        // The layout reads the cookie and sends the new messages; client state is kept.
        router.refresh();
    };

    return (
        <div className="fixed bottom-4 left-4 z-30 sm:bottom-8 sm:left-8">
            <select
                aria-label="Language"
                className="bg-brand-cream text-brand-border font-fredoka comic-border-thick shadow-comic-sm cursor-pointer appearance-none rounded-full py-3 pr-9 pl-4 text-xs font-bold"
                onChange={(event) => switchLocale(event.target.value)}
                value={locale}
            >
                {Object.values(Locale).map((value) => (
                    <option key={value} value={value}>
                        {LOCALE_LABELS[value]}
                    </option>
                ))}
            </select>
            <ChevronDownIcon
                aria-hidden
                className="text-brand-border pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
            />
        </div>
    );
});
