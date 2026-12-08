import { Locale } from '@dimensiondev/enums';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';

/** The language picked on this page. It does not change the language of firefly.social. */
export const NOTICE_LOCALE_COOKIE = 'firefly-is-back-locale';

/** The Firefly app's language, stored by `AppLanguageSync` because only the client can ask the app for it. */
export const NOTICE_APP_LOCALE_COOKIE = 'firefly-is-back-app-locale';

/**
 * The first supported locale among the cookie values, in order of priority. The browser language is
 * ignored on purpose: without a choice on this page or in Firefly, the notice opens in English.
 */
export function resolveNoticeLocale(cookieValues: Array<string | undefined>): Locale {
    const supported = Object.values(Locale);
    for (const value of cookieValues) {
        const match = supported.find((locale) => locale === value);
        if (match) return match;
    }
    return Locale.en;
}

/** The app reports tags such as `zh_CN`, `zh_tw` or `ja`. */
export function resolveAppLocale(language: string): Locale {
    const tag = language.toLowerCase().replaceAll('_', '-');
    if (tag.startsWith('zh')) return /^zh-(hant|tw|hk|mo)\b/.test(tag) ? Locale.zhHant : Locale.zhHans;
    return resolveLanguageLocale(tag);
}
