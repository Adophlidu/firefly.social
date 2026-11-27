import { AdvertisementType } from '@dimensiondev/enums';

import type { Advertisement } from '#/types/advertisement.js';

export const FALLBACK_ADVERTISEMENT: Advertisement = {
    sort: 0,
    image: 'https://media.firefly.land/advertisement/download.png',
    link: 'https://about.firefly.social/',
    type: AdvertisementType.Link,
};
