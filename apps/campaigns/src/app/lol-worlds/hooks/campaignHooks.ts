import { createCampaignHooks } from '@dimensiondev/campaign/app/createCampaignHooks';

import { campaign } from '#/app/lol-worlds/campaign.js';

export const { useLoginState, useLogin, useAccountQuerySync, useAccountProfile, usePolymarketAccount } =
    createCampaignHooks(campaign);
