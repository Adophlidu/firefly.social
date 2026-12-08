import { createCampaign } from '#/shared/createCampaign.js';

/** The shared campaign runtime: backend selection, the Firefly session and the API client. */
export const campaign = createCampaign('lol-worlds');

/** Prefix of every query whose data belongs to the signed-in account. */
export const ACCOUNT_QUERY_KEY = campaign.accountQueryKey;

export const { requestFireflyApi, fetchFireflyAccountId, fetchPolymarketWalletBalance, openFireflyPage } = campaign;
