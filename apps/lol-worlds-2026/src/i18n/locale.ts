export type Locale = 'en' | 'es' | 'ja' | 'ko' | 'zh-Hans' | 'zh-Hant';

export const locales: Locale[] = ['en', 'es', 'ja', 'ko', 'zh-Hans', 'zh-Hant'];
export const defaultLocale: Locale = 'en';

/** Locales rendered on the World Cup activity. */
export const activityLocales: Locale[] = locales;

/** Resolve locale for this embedded activity (pass-through). */
export function toActivityLocale(locale: Locale): Locale {
    return locale;
}

export function resolveLanguageLocale(language: string | undefined): Locale {
    if (!language) return defaultLocale;
    const lang = language.toLowerCase();

    if (lang.startsWith('en')) return 'en';
    if (lang.startsWith('es')) return 'es';
    if (lang.startsWith('ja')) return 'ja';
    if (lang.startsWith('ko')) return 'ko';
    if (lang.startsWith('zh')) {
        if (['zh-tw', 'zh-hk', 'zh-mo', 'zh-hant'].some((l) => lang.includes(l))) {
            return 'zh-Hant';
        }
        return 'zh-Hans';
    }

    return defaultLocale;
}

export function isValidLocale(value: string | undefined): value is Locale {
    return !!value && locales.includes(value as Locale);
}

export function resolveActivityLocale(language: string | undefined): Locale {
    return toActivityLocale(resolveLanguageLocale(language));
}

export function resolveActivityLocaleFromCookie(
    cookieValue: string | undefined,
    acceptLanguage: string | undefined,
): Locale {
    if (isValidLocale(cookieValue)) {
        return toActivityLocale(cookieValue);
    }

    const headerLang = acceptLanguage?.split(',')[0];
    return resolveActivityLocale(headerLang);
}

export const localeToHtmlLang: Record<Locale, string> = {
    en: 'en',
    es: 'es',
    ja: 'ja',
    ko: 'ko',
    'zh-Hans': 'zh-CN',
    'zh-Hant': 'zh-TW',
};

export const localeToOgLocale: Record<Locale, string> = {
    en: 'en_US',
    es: 'es_ES',
    ja: 'ja_JP',
    ko: 'ko_KR',
    'zh-Hans': 'zh_CN',
    'zh-Hant': 'zh_TW',
};
