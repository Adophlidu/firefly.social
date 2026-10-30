import { createAiQuotaClient } from '@dimensiondev/ai-quota/client';
import { FireflyAuthClient } from '@dimensiondev/auth';

import { settings } from '#/settings/index.js';

const fireflyAuthClient = new FireflyAuthClient({ mode: 'web' });

/** Shared AI quota client for settings, ChatEmbed, and redeem flows. */
export const aiQuotaClient = createAiQuotaClient({
    baseUrl: () => settings.FIREFLY_ROOT_URL,
    getAccessToken: () => fireflyAuthClient.getAccessToken(),
});
