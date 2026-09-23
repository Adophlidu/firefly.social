import { Locale } from '@dimensiondev/enums';
import { normalizeLocale } from '@dimensiondev/utils/readCookie';

/** Narrows an untrusted locale string (route param, cookie) to a supported `Locale`, defaulting to English. */
export function resolveLocale(locale: string | undefined | null): Locale {
    return normalizeLocale(locale) ?? Locale.en;
}
