'use client';

import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { LOCALE_COOKIE } from '@dimensiondev/campaign/i18n/locale';
import { Locale } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';
import { useRouter } from 'next/navigation.js';
import { useLocale } from 'next-intl';
import { memo } from 'react';

import { NOTICE_APP_CHOICE_COOKIE } from '#/app/firefly-is-back/locale.js';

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
        const cookie = nativeBridgeProvider.supported ? NOTICE_APP_CHOICE_COOKIE : LOCALE_COOKIE;
        document.cookie = `${cookie}=${next};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};samesite=lax`;
        // The layout reads the cookie and sends the new messages.
        router.refresh();
        // The embedding site re-renders in the new language right away, not only on its next load.
        if (isEmbedded()) void iframeBridgeProvider.request(IframeBridgeMethod.CHANGE_LANGUAGE, { locale: next });
    };

    return (
        <div className="relative shrink-0 self-end sm:self-auto">
            <select
                aria-label="Language"
                className="border-line text-ink h-10 cursor-pointer appearance-none rounded-full border bg-white pr-9 pl-4 text-sm font-semibold"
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
                className="text-ink pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
            />
        </div>
    );
});
