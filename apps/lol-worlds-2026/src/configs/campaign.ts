import { createCampaignApp } from '@dimensiondev/campaign/app/createCampaignApp';
import { envs } from '@dimensiondev/envs/lol-worlds-2026';

/** The shared campaign runtime: backend selection, the Firefly session and the API client. */
export const campaign = createCampaignApp({
    standaloneHost: 'firefly-lol-worlds-2026.firefly.social',
    apiUrl: envs.external.NEXT_PUBLIC_API_URL,
    vercelEnv: envs.external.NEXT_PUBLIC_VERCEL_ENV,
    basePath: '/lol-worlds-iframe',
    serviceName: 'firefly-lol-worlds-2026',
    accountQueryKey: ['lol-worlds', 'account'],
});

/** Prefix of every query whose data belongs to the signed-in account. */
export const ACCOUNT_QUERY_KEY = campaign.accountQueryKey;

export const { requestFireflyApi, fetchFireflyAccountId, fetchPolymarketWalletBalance, openFireflyPage } = campaign;
