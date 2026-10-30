import { createAiQuotaClient } from '@dimensiondev/ai-quota/client';
import { FireflyAuthClient } from '@dimensiondev/auth';

import { getFireflyRootUrl } from '#/lib/fireflyApiRoot.js';

const fireflyAuthClient = new FireflyAuthClient({ mode: 'web', fireflyRootUrl: getFireflyRootUrl });

/** Chat-owned AI quota client (standalone and embedded). */
export const aiQuotaClient = createAiQuotaClient({
    baseUrl: getFireflyRootUrl,
    getAccessToken: () => fireflyAuthClient.getAccessToken(),
});
