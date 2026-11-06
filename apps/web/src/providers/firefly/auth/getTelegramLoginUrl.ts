import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { TelegramLoginBotResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getTelegramLoginUrl() {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/get/telegram/bot/url', { os: 'web' });
    // Optional auth: fetch() attaches the Firefly token when signed in (binding
    // Telegram to the current account) and sends anonymously otherwise.
    const response = await fireflySessionHolder.fetch<TelegramLoginBotResponse>(url);
    const data = resolveFireflyResponseData(response);
    return data.url;
}
