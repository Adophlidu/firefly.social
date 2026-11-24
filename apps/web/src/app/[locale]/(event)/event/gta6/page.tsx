import type { Metadata } from 'next';
import { cacheLife } from 'next/cache.js';

import { GTA6_EVENT_FALLBACK_PERIOD, GTA6_EVENT_NAME } from '#/components/Gta6Event/constants.js';
import { Gta6EventModal } from '#/components/Gta6Event/Gta6EventModal.js';
import { GTA6_EVENT_PATHNAME } from '#/constants/gta6Event.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { resolveActivityPeriod } from '#/helpers/resolveActivityPeriod.js';
import { createEventMetadataFromActivity } from '#/providers/firefly/metadata/createEventMetadataFromActivity.js';
import { getEventPageData } from '#/providers/firefly/metadata/getEventPageData.js';

// Cached so the page stays prerendered. An uncached fetch here makes the route dynamic, and a
// client navigation then mounts the prefetched shell and remounts it when the response lands,
// which replays every entrance animation.
async function getCachedEventPageData() {
    'use cache';
    cacheLife({ revalidate: 300 });
    return getEventPageData(GTA6_EVENT_NAME);
}

export async function generateMetadata(): Promise<Metadata> {
    // Title, description and OG image come from the backend activity once it is configured.
    const data = await getCachedEventPageData();
    if (data) return createEventMetadataFromActivity(data, GTA6_EVENT_NAME, GTA6_EVENT_PATHNAME);

    return createSiteMetadata(GTA6_EVENT_PATHNAME, {
        title: 'GTA 6 x Polymarket Mission: Back to Vice City',
        description: 'Trade GTA 6 markets on Firefly for three ways to win a US PSN/Xbox gift card or USDC!',
    });
}

export default async function Page() {
    // The event period follows the backend activity, so ops can move it without a release.
    const data = await getCachedEventPageData();
    return <Gta6EventModal period={resolveActivityPeriod(data, GTA6_EVENT_FALLBACK_PERIOD)} />;
}
