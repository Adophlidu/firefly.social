import { createCampaignHooks } from '@dimensiondev/campaign/app/createCampaignHooks';

import { createCampaign } from '#/shared/createCampaign.js';
import { createCampaignEvents } from '#/shared/telemetry.js';

const SLUG = 'wrapped-2026';

export const campaign = createCampaign(SLUG);
export const campaignEvents = createCampaignEvents(campaign, SLUG);
export const { useLoginState, useLogin, useAccountQuerySync, useAccountProfile } = createCampaignHooks(campaign);
