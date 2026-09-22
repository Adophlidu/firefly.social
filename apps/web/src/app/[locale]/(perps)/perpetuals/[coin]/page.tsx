import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import { resolvePerpsMarketRouteParam } from '#/components/Perps/marketSelection.js';
import { PerpetualsPage } from '#/components/Perps/PerpetualsPage.js';
import { PerpetualsSkeleton } from '#/components/Perps/PerpetualsSkeleton.js';
import { PerpsClientProvider } from '#/components/Perps/PerpsClientProvider.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

// This page awaits its params before rendering, so it is allowed to block
// instead of suspending the whole application.
export const instant = false;

interface Props {
    params: Promise<{ coin: string }>;
}

export default async function Page({ params }: Props) {
    if (!FEATURE_FLAGS.perpetuals) notFound();

    const { coin: routeCoin } = await params;
    const coin = resolvePerpsMarketRouteParam(routeCoin);
    if (!coin) notFound();

    return (
        <PerpsClientProvider>
            <Suspense fallback={<PerpetualsSkeleton />}>
                <PerpetualsPage coin={coin} />
            </Suspense>
        </PerpsClientProvider>
    );
}
