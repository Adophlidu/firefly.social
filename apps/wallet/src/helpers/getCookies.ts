import { Locale, SiteCookies } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import { normalizeLocale, readCookieValue, readLocaleFromCookie } from '@dimensiondev/utils/readCookie';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';

function resolveLocale(locale: string): Locale {
    return isValidEnumValue(locale, Locale) ? (locale as Locale) : resolveLanguageLocale(bom.navigator?.language);
}

function getClientCookies(name: SiteCookies) {
    return readCookieValue(bom.document?.cookie ?? '', name);
}

export function getLocalFromClientCookies() {
    const locale = getClientCookies(SiteCookies.Locale);
    return locale ? resolveLocale(locale) : resolveLanguageLocale(bom.navigator?.language);
}

// Mirrors apps/web's proxy resolution (src/proxy/handlers/localeRewrite.ts): the `locale`
// cookie when it holds a supported locale, else the first Accept-Language entry, else English.
// The ;q= weight is stripped because resolveLanguageLocale matches whole tags
// ('zh-CN;q=0.9' would otherwise fall through to zh-Hant instead of zh-Hans).
export function getLocaleFromRequest(request: Request): Locale {
    const cookie = normalizeLocale(readLocaleFromCookie(request.headers.get('cookie') ?? ''));
    if (cookie) return cookie;
    const acceptLanguage = request.headers.get('accept-language')?.split(',')[0]?.split(';')[0]?.trim();
    return resolveLanguageLocale(acceptLanguage);
}

function useCookie(key: SiteCookies) {
    return getClientCookies(key);
}

export function useLocale() {
    const localeFromCookie = useCookie(SiteCookies.Locale);
    const locale = localeFromCookie || resolveLanguageLocale(bom.navigator?.language);
    return resolveLocale(locale);
}
