import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async () => {
    const locale = await getRequestLocale();

    return {
        locale,
        messages: (await import(`../messages/${locale}.json`)).default,
    };
});
