import { cookies, headers } from 'next/headers';

import { type Locale, LOCALE_COOKIE, resolveLocaleFromCookie } from '#/i18n/locale.js';

/** Server only: the request locale from apps/web's `locale` cookie, else `Accept-Language`. */
export async function getRequestLocale(): Promise<Locale> {
    const cookieStore = await cookies();
    const headersList = await headers();
    return resolveLocaleFromCookie(
        cookieStore.get(LOCALE_COOKIE)?.value,
        headersList.get('Accept-Language') ?? undefined,
    );
}
