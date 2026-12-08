import { defaultLocale, isValidLocale, type Locale } from '@dimensiondev/campaign/i18n/locale';

/** The language picked on this page. The shared `locale` cookie and the browser language are ignored on purpose. */
export const NOTICE_LOCALE_COOKIE = 'firefly-is-back-locale';

/** The notice opens in English for everyone; other languages show only after the visitor picks one. */
export function resolveNoticeLocale(cookieValue: string | undefined): Locale {
    return isValidLocale(cookieValue) ? cookieValue : defaultLocale;
}
