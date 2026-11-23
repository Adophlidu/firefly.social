import { SITE_URL } from '@dimensiondev/envs/web';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';
import urlcat from 'urlcat';

import {
    resolvePerpsMarketRouteParam,
    toPerpsCoinDisplayName,
    toPerpsMarketPath,
    toRawPerpsMarketName,
} from '#/components/Perps/marketSelection.js';
import { PerpetualsPage } from '#/components/Perps/PerpetualsPage.js';
import { PerpetualsSkeleton } from '#/components/Perps/PerpetualsSkeleton.js';
import { PerpsClientProvider } from '#/components/Perps/PerpsClientProvider.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

// This page awaits its params before rendering, so it is allowed to block
// instead of suspending the whole application.
export const instant = false;

interface Props {
    params: Promise<{ coin: string }>;
}

/** A shared market link previews as a card with the live price instead of the site default. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { coin: routeCoin } = await params;
    const coin = FEATURE_FLAGS.perpetuals ? resolvePerpsMarketRouteParam(routeCoin) : null;
    if (!coin) return createSiteMetadata('/perpetuals');

    const name = toPerpsCoinDisplayName(coin);
    const title = `Trade ${name}-USDC perps on Firefly`;
    const description = `Go long or short on ${name} with leverage, right next to what your network is trading. Powered by Hyperliquid.`;
    const image = urlcat(SITE_URL, '/api/og/perps/market/:coin/image', { coin: toRawPerpsMarketName(coin) });

    return createSiteMetadata(toPerpsMarketPath(coin), {
        title,
        description,
        openGraph: { type: 'website', title, description, images: [image] },
        twitter: { card: 'summary_large_image', title, description, images: [image] },
    });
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
