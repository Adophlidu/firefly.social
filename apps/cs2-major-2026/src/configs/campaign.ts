import { createCampaignApp } from '@dimensiondev/campaign/app/createCampaignApp';
import { envs } from '@dimensiondev/envs/cs2-major-2026';

/** The shared campaign runtime: backend selection, the Firefly session and the API client. */
export const campaign = createCampaignApp({
    standaloneHost: 'firefly-cs2-major-2026.firefly.social',
    apiUrl: envs.external.NEXT_PUBLIC_API_URL,
    vercelEnv: envs.external.NEXT_PUBLIC_VERCEL_ENV,
    basePath: '/cs2-iframe',
    serviceName: 'firefly-cs2-major-2026',
    accountQueryKey: ['cs2-major', 'account'],
});

/** Prefix of every query whose data belongs to the signed-in account. */
export const ACCOUNT_QUERY_KEY = campaign.accountQueryKey;

export const { requestFireflyApi, fetchFireflyAccountId, ensurePolymarketProxyAddress, openFireflyPage } = campaign;
