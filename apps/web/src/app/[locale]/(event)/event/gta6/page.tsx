import type { Metadata } from 'next';

import { GTA6_EVENT_NAME, GTA6_EVENT_PATHNAME } from '#/components/Gta6Event/constants.js';
import { Gta6EventModal } from '#/components/Gta6Event/Gta6EventModal.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { createEventMetadataFromActivity } from '#/providers/firefly/metadata/createEventMetadataFromActivity.js';
import { getEventPageData } from '#/providers/firefly/metadata/getEventPageData.js';

export async function generateMetadata(): Promise<Metadata> {
    // Title, description and OG image come from the backend activity once it is configured.
    const data = await getEventPageData(GTA6_EVENT_NAME);
    if (data) return createEventMetadataFromActivity(data, GTA6_EVENT_NAME, GTA6_EVENT_PATHNAME);

    return createSiteMetadata(GTA6_EVENT_PATHNAME, {
        title: 'GTA 6 x Polymarket Mission: Back to Vice City',
        description: 'Trade GTA 6 markets on Firefly for three ways to win a US PSN/Xbox gift card or USDC!',
    });
}

export default function Page() {
    return <Gta6EventModal />;
}
