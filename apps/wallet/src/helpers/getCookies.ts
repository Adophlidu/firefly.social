import { Locale, SiteCookies } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import { readCookieValue } from '@dimensiondev/utils/readCookie';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';

export function resolveLocale(locale: string): Locale {
    return isValidEnumValue(locale, Locale) ? (locale as Locale) : resolveLanguageLocale(bom.navigator?.language);
}

export function getClientCookies(name: SiteCookies) {
    return readCookieValue(bom.document?.cookie ?? '', name);
}

export async function getCookie(name: SiteCookies) {
    // In TanStack Start, cookies are only accessible client-side via document.cookie
    // For server-side, cookies should be passed through route loaders
    return getClientCookies(name);
}

export async function resolveClientLocale() {
    // In client environment, use navigator.language
    return resolveLanguageLocale(bom.navigator?.language);
}

export async function getLocaleFromCookies() {
    const locale = await getCookie(SiteCookies.Locale);
    return locale ? resolveLocale(locale) : resolveClientLocale();
}

export function getLocalFromClientCookies() {
    const locale = getClientCookies(SiteCookies.Locale);
    return locale ? resolveLocale(locale) : resolveLanguageLocale(bom.navigator?.language);
}

export function useCookie(key: SiteCookies) {
    return getClientCookies(key);
}

export function useLocale() {
    const localeFromCookie = useCookie(SiteCookies.Locale);
    const locale = localeFromCookie || resolveLanguageLocale(bom.navigator?.language);
    return resolveLocale(locale);
}
