import type { Locale } from '@dimensiondev/enums';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Response } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export interface PerpsCategory {
    name: string;
    display_name: string;
    children?: PerpsCategory[];
}

export async function getPerpsCategories(locale: Locale) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/perps/category', { locale });
    const response = await fireflySessionHolder.fetch<Response<PerpsCategory[]>>(url);
    return resolveFireflyResponseData(response);
}
