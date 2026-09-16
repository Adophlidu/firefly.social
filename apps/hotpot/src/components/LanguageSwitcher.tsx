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

export const LanguageSwitcher = memo(function LanguageSwitcher() {
    const { locale, setLocale } = useLocale();

    return (
        <select
            aria-label="Language"
            className="bg-brand-cream text-brand-border font-fredoka comic-border-thick shadow-comic-sm fixed bottom-4 left-4 z-30 cursor-pointer rounded-full px-4 py-3 text-xs font-bold sm:bottom-8 sm:left-8"
            onChange={(event) => setLocale(event.target.value as Locale)}
            value={locale}
        >
            {Object.values(Locale).map((value) => (
                <option key={value} value={value}>
                    {LOCALE_LABELS[value]}
                </option>
            ))}
        </select>
    );
});
