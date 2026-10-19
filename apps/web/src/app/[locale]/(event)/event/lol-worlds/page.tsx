import { SITE_NAME } from '@dimensiondev/constants/static';
import type { Metadata } from 'next';

import { LolWorldsModal } from '#/components/LolWorlds/LolWorldsModal.js';

/**
 * FW-8287 LoL Worlds 2026 points contest. Hardcoded metadata for now — swap to
 * `getEventPageMetadata('lol-worlds-2026', '/event/lol-worlds')` once the ops
 * activity record exists so the title/OG follow the dashboard content.
 */
export async function generateMetadata(): Promise<Metadata> {
    const title = 'LoL Worlds 2026 Prediction Campaign';
    const description =
        'Deposit to get 100 contest points, predict 30+ Worlds playoff matches and climb the dynamic-ratio leaderboard for a share of the $20,000+ prize pool.';

    return {
        metadataBase: 'https://firefly.social/',
        title,
        itunes: {
            appId: '1640183078',
        },
        description,
        openGraph: {
            type: 'website',
            url: 'https://firefly.social/event/lol-worlds',
            siteName: SITE_NAME,
            title,
            description,
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
        },
        manifest: '/site.webmanifest',
        alternates: {
            canonical: 'https://firefly.social/event/lol-worlds',
        },
    };
}

export default function Page() {
    return <LolWorldsModal />;
}
