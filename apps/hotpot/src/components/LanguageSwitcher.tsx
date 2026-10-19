'use client';

import { Locale } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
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
            <ChevronDownIcon
                aria-hidden
                className="text-brand-border pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
            />
        </div>
    );
});
