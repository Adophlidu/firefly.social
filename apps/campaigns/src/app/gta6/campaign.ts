import { createCampaign } from '#/shared/createCampaign.js';

/** The page only reads public data, so it has no sign-in hooks. */
export const campaign = createCampaign('gta6');
