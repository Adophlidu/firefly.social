import { AdvertisementType } from '@dimensiondev/enums';

import type { Advertisement } from '#/types/advertisement.js';

export const FALLBACK_ADVERTISEMENT: Advertisement = {
    sort: 0,
    // Served from public/ so the ad survives an outage of the media CDN.
    image: '/image/advertisement/download.webp',
    link: 'https://about.firefly.social/',
    type: AdvertisementType.Link,
};
