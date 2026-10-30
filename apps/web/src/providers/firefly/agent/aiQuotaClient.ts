import { createAiQuotaClient } from '@dimensiondev/ai-quota/client';
import { FireflyAuthClient } from '@dimensiondev/auth';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { settings } from '#/settings/index.js';

// Rotates against the same API and policy as SessionHolder.
const fireflyAuthClient = new FireflyAuthClient({
    mode: 'web',
    fireflyRootUrl: settings.FIREFLY_ROOT_URL,
    policy: envs.external.NEXT_PUBLIC_FIREFLY_JWT_V3 === STATUS.Enabled ? 'auto' : 'legacy',
});

/** Shared AI quota client for settings, ChatEmbed, and redeem flows. */
export const aiQuotaClient = createAiQuotaClient({
    baseUrl: () => settings.FIREFLY_ROOT_URL,
    getAccessToken: () => fireflyAuthClient.getAccessToken(),
});
