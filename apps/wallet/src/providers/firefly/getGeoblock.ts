import type { GeoblockResponse, GeoblockResponseWrapper } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { getFireflyRootUrl } from '#/helpers/getFireflyRootUrl.js';

export async function getGeoblock(): Promise<GeoblockResponse> {
    const url = urlcat(getFireflyRootUrl(), '/v1/geoblock');
    const response = await fetch(url);
    const data: GeoblockResponseWrapper = await response.json();
    return resolveFireflyResponseData(data);
}
