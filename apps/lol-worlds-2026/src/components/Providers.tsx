'use client';

import { initCampaignExceptionTracker } from '@dimensiondev/campaign/observability/exceptionTracker';
import { CampaignProviders } from '@dimensiondev/campaign/providers/CampaignProviders';
import type { ReactNode } from 'react';

import { GlobalDataProvider } from '#/components/GlobalDataProvider.js';
import { campaign } from '#/configs/campaign.js';

initCampaignExceptionTracker(campaign);

export function Providers({ children }: { children: ReactNode }) {
    return (
        <CampaignProviders>
            <GlobalDataProvider>{children}</GlobalDataProvider>
        </CampaignProviders>
    );
}
