import { campaign } from '#/app/cs2/campaign.js';
import { createCampaignEvents } from '#/shared/telemetry.js';

export const {
    resetAccountId,
    captureJoinClick,
    captureShareClick,
    /**
     * View Games navigates the parent shell, which tears this iframe down; the caller waits a
     * moment after this resolves so the GA hit is not cancelled.
     */
    captureRedirectClick,
    capturePolymarketEventOpen,
} = createCampaignEvents(campaign, 'cs2');
