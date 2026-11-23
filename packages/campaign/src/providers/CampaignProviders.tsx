'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';

import { createCampaignQueryClient } from '#/providers/queryClient.js';

/**
 * react-query for a campaign microsite, reporting failures to the exception tracker. Call
 * `initCampaignExceptionTracker(campaign)` at module level in the app's own client provider
 * module, so the global handlers are installed before anything renders.
 */
export function CampaignProviders({ children }: { children: ReactNode }) {
    const [queryClient] = useState(createCampaignQueryClient);

    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
