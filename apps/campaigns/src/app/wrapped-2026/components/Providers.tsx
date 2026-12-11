'use client';

import { initCampaignExceptionTracker } from '@dimensiondev/campaign/observability/exceptionTracker';
import { CampaignProviders } from '@dimensiondev/campaign/providers/CampaignProviders';
import type { ReactNode } from 'react';

import { campaign } from '#/app/wrapped-2026/campaign.js';

initCampaignExceptionTracker(campaign);

export function Providers({ children }: { children: ReactNode }) {
    return <CampaignProviders>{children}</CampaignProviders>;
}
