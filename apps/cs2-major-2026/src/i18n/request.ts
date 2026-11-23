import { resolveLocaleFromCookie } from '@dimensiondev/campaign/i18n/locale';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/headers's types without an exports map (see apps/hotpot/src/app/layout.tsx for the same issue with next/font/google).
import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async () => {
    const cookieStore = await cookies();
    const headersList = await headers();
    const locale = resolveLocaleFromCookie(
        cookieStore.get('locale')?.value,
        headersList.get('Accept-Language') ?? undefined,
    );

    return {
        locale,
        messages: (await import(`../messages/${locale}.json`)).default,
    };
});
