import { Locale } from '@dimensiondev/enums';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';

/** The Firefly app's language, stored by `AppLanguageSync` because only the client can ask the app for it. */
export const WRAPPED_APP_LOCALE_COOKIE = 'wrapped-2026-app-locale';

/**
 * First supported locale among the cookie values. Browser `Accept-Language` is ignored on purpose:
 * without a choice in Firefly / apps/web, this campaign opens in English.
 */
export function resolveWrappedLocale(cookieValues: Array<string | undefined>): Locale {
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
