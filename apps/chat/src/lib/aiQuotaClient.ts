import { createAiQuotaClient } from '@dimensiondev/ai-quota/client';
import { FireflyAuthClient } from '@dimensiondev/auth';
import { FIREFLY_ROOT_URL } from '@dimensiondev/constants/static';

const fireflyAuthClient = new FireflyAuthClient({ mode: 'web' });

/** Chat-owned AI quota client (standalone and embedded). */
export const aiQuotaClient = createAiQuotaClient({
    baseUrl: FIREFLY_ROOT_URL,
    getAccessToken: () => fireflyAuthClient.getAccessToken(),
});
