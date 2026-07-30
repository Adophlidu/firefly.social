import { Suspense } from 'react';

import { decodePerpsMarketRouteParam } from '@/components/Perps/marketSelection.js';
import { PerpetualsPage } from '@/components/Perps/PerpetualsPage.js';
import { PerpetualsSkeleton } from '@/components/Perps/PerpetualsSkeleton.js';
import { PerpsClientProvider } from '@/components/Perps/PerpsClientProvider.js';
import { FEATURE_FLAGS } from '@/constants/featureFlags.js';
import { notFound } from '@/esm/navigation/server.js';

interface Props {
    params: Promise<{ coin: string }>;
}

export default async function Page({ params }: Props) {
    if (!FEATURE_FLAGS.perpetuals) notFound();

    const { coin: routeCoin } = await params;
    const coin = decodePerpsMarketRouteParam(routeCoin);
    if (!coin) notFound();

    return (
        <PerpsClientProvider>
            <Suspense fallback={<PerpetualsSkeleton />}>
                <PerpetualsPage coin={coin} />
            </Suspense>
        </PerpsClientProvider>
    );
}
