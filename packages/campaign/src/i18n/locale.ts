/** Locales the next-intl campaign microsites ship messages for. */
export type Locale = 'en' | 'zh-Hans' | 'zh-Hant';

const locales: Locale[] = ['en', 'zh-Hans', 'zh-Hant'];
export const defaultLocale: Locale = 'en';

/** Name of apps/web's locale cookie, shared with the embed through the same-origin rewrite. */
export const LOCALE_COOKIE = 'locale';

/** The language picked with a campaign's switcher inside the Firefly app. Wins over the app's language. */
export const APP_LOCALE_CHOICE_COOKIE = 'campaign-app-locale-choice';

export function resolveLanguageLocale(language: string | undefined): Locale {
    if (!language) return defaultLocale;
    const lang = language.toLowerCase();

    if (lang.startsWith('en')) return 'en';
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

/**
 * The request locale: apps/web's `locale` cookie when it holds a locale this app ships (it also
 * holds ones it lacks), otherwise the first `Accept-Language` tag.
 */
export function resolveLocaleFromCookie(cookieValue: string | undefined, acceptLanguage: string | undefined): Locale {
    if (isValidLocale(cookieValue)) return cookieValue;
    return resolveLanguageLocale(acceptLanguage?.split(',')[0]);
}

export const localeToHtmlLang: Record<Locale, string> = {
    en: 'en',
    'zh-Hans': 'zh-CN',
    'zh-Hant': 'zh-TW',
};

export const localeToOgLocale: Record<Locale, string> = {
    en: 'en_US',
    'zh-Hans': 'zh_CN',
    'zh-Hant': 'zh_TW',
};
