'use client';

import { Locale } from '@dimensiondev/enums';
import { memo } from 'react';

import { useLocale } from '#/components/LinguiClientProvider.js';

// Language names are shown in their own script and intentionally not run through Lingui.
const LOCALE_LABELS: Record<Locale, string> = {
    [Locale.en]: 'English',
    [Locale.es]: 'Español',
    [Locale.ja]: '日本語',
    [Locale.ko]: '한국어',
    [Locale.zhHans]: '简体中文',
    [Locale.zhHant]: '繁體中文',
};

// Heroicons 20/solid chevron-down.
function ChevronDownIcon() {
    return (
        <svg
            aria-hidden="true"
            className="text-brand-border pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
            fill="currentColor"
            viewBox="0 0 20 20"
        >
            <path
                clipRule="evenodd"
                d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                fillRule="evenodd"
            />
        </svg>
    );
}

export const LanguageSwitcher = memo(function LanguageSwitcher() {
    const { locale, setLocale } = useLocale();

    return (
        <div className="fixed bottom-4 left-4 z-30 sm:bottom-8 sm:left-8">
            <select
                aria-label="Language"
                className="bg-brand-cream text-brand-border font-fredoka comic-border-thick shadow-comic-sm cursor-pointer appearance-none rounded-full py-3 pr-9 pl-4 text-xs font-bold"
                onChange={(event) => setLocale(event.target.value as Locale)}
                value={locale}
            >
                {Object.values(Locale).map((value) => (
                    <option key={value} value={value}>
                        {LOCALE_LABELS[value]}
                    </option>
                ))}
            </select>
            <ChevronDownIcon />
        </div>
    );
});
