import { SITE_NAME } from '@dimensiondev/constants/static';
import { ActivityStatus } from '@dimensiondev/enums';
import type { Metadata } from 'next';
import { cacheLife } from 'next/cache.js';

import { WorldCupModal } from '#/components/WorldCup/WorldCupModal.js';
import { dynamic } from '#/esm/dynamic.js';
import { isActivityOfflineExpired } from '#/helpers/isActivityOfflineExpired.js';
import { getEventPageData } from '#/providers/firefly/metadata/getEventPageData.js';

const ActivityEndedDialog = dynamic(
    () => import('#/components/Activity/ActivityEndedDialog.js').then((m) => m.ActivityEndedDialog),
    { ssr: false },
);

const FIFA_EVENT_NAME = 'fifa';

// The offline check reads Date.now(), so it runs inside the cache: a static
// prerender aborts on an uncached current-time read.
async function getCachedEventPageData() {
    'use cache';
    cacheLife({ revalidate: 300 });
    const data = await getEventPageData(FIFA_EVENT_NAME);
    const offlineExpired = data?.status === ActivityStatus.Ended && isActivityOfflineExpired(data);
    return { data, offlineExpired };
}

export async function generateMetadata(): Promise<Metadata> {
    return {
        metadataBase: 'https://firefly.social/',
        title: 'FIFA Prediction Festival',
        itunes: {
            appId: '1640183078',
        },
        description:
            'Back your favorite team on Firefly and turn your soccer insights into real rewards with a massive $50,000 prize pool!',
        openGraph: {
            type: 'website',
            url: 'https://firefly.social/event/fifa',
            siteName: SITE_NAME,
            title: 'FIFA Prediction Festival',
            description:
                'Back your favorite team on Firefly and turn your soccer insights into real rewards with a massive $50,000 prize pool!',
            images: ['https://media.firefly.land/upload/2eee5327-5751-491d-98f6-e70707f31f19.png'],
        },
        twitter: {
            card: 'summary_large_image',
            title: 'FIFA Prediction Festival',
            description:
                'Back your favorite team on Firefly and turn your soccer insights into real rewards with a massive $50,000 prize pool!',
            images: ['https://media.firefly.land/upload/2eee5327-5751-491d-98f6-e70707f31f19.png'],
        },
        manifest: '/site.webmanifest',
        icons: [
            {
                url: '/android-chrome-192x192.png',
                sizes: '192x192',
                type: 'image/png',
            },
            {
                url: '/android-chrome-384x384.png',
                sizes: '384x384',
                type: 'image/png',
            },
            {
                rel: 'icon',
                url: '/favicon.ico',
            },
            {
                rel: 'apple-touch-icon',
                url: '/apple-touch-icon.png',
            },
        ],
        alternates: {
            canonical: 'https://firefly.social/event/fifa',
        },
    };
}

export default async function Page() {
    const { data, offlineExpired } = await getCachedEventPageData();
    if (data && offlineExpired) {
        return <ActivityEndedDialog data={data} />;
    }

    return <WorldCupModal />;
}
