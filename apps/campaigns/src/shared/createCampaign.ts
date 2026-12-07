import { createCampaignApp } from '@dimensiondev/campaign/app/createCampaignApp';
import { envs } from '@dimensiondev/envs/campaigns';

import { BASE_PATH, STANDALONE_HOST } from '#/shared/site.js';

/** The runtime of one campaign: backend selection, the Firefly session and the API client. */
export function createCampaign(slug: string) {
    return createCampaignApp({
        standaloneHost: STANDALONE_HOST,
        apiUrl: envs.external.NEXT_PUBLIC_API_URL,
        vercelEnv: envs.external.NEXT_PUBLIC_VERCEL_ENV,
        basePath: BASE_PATH,
        serviceName: `firefly-campaign-${slug}`,
        accountQueryKey: [slug, 'account'],
    });
}
