import { Locale, SiteCookies } from '@dimensiondev/enums';

import { isValidEnumValue } from '#/isValidEnumValue.js';

function escapeRegExp(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Reads a named cookie from a raw `Cookie` header or `document.cookie`. */
export function readCookieValue(cookie: string, name: string): string {
    const match = cookie.match(new RegExp(`(?:^|;\\s*)${escapeRegExp(name)}=([^;]*)`));
    if (!match?.[1]) return '';

    try {
        return decodeURIComponent(match[1]);
    } catch {
        return match[1];
    }
}

/** Reads the `locale` cookie apps/web writes. */
export function readLocaleFromCookie(cookie: string): string {
    return readCookieValue(cookie, SiteCookies.Locale);
}

export function normalizeLocale(value: string | undefined | null): Locale | undefined {
    return value && isValidEnumValue(value, Locale) ? (value as Locale) : undefined;
}
