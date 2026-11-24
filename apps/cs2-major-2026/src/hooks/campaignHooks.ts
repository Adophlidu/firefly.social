import { createCampaignHooks } from '@dimensiondev/campaign/app/createCampaignHooks';

import { campaign } from '#/configs/campaign.js';

export const { useLoginState, useLogin, useAccountQuerySync, useAccountProfile, usePolymarketAccount } =
    createCampaignHooks(campaign);
