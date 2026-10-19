// @ts-expect-error -- TS7's NodeNext resolution can't find next/headers's types without an exports map (see apps/hotpot/src/app/layout.tsx for the same issue with next/font/google).
import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

import { resolveActivityLocaleFromCookie } from '#/i18n/locale.js';

export type { Locale } from '#/i18n/locale.js';
export { activityLocales, defaultLocale, locales, toActivityLocale } from '#/i18n/locale.js';

export default getRequestConfig(async () => {
    const cookieStore = await cookies();
    const headersList = await headers();
    const locale = resolveActivityLocaleFromCookie(
        cookieStore.get('locale')?.value,
        headersList.get('Accept-Language') ?? undefined,
    );

    return {
        locale,
        messages: (await import(`../messages/${locale}.json`)).default,
    };
});
