'use client';

import { initCampaignExceptionTracker } from '@dimensiondev/campaign/observability/exceptionTracker';
import { CampaignProviders } from '@dimensiondev/campaign/providers/CampaignProviders';
import type { ReactNode } from 'react';

import { campaign } from '#/app/lol-worlds/campaign.js';
import { GlobalDataProvider } from '#/app/lol-worlds/components/GlobalDataProvider.js';

initCampaignExceptionTracker(campaign);

export function Providers({ children }: { children: ReactNode }) {
    return (
        <CampaignProviders>
            <GlobalDataProvider>{children}</GlobalDataProvider>
        </CampaignProviders>
    );
}
