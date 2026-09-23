import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { DesktopLinkInfoResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getDesktopSyncLinkInfo() {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/desktop/sync/linkInfo');
    const response = await fireflySessionHolder.fetchWithSession<DesktopLinkInfoResponse>(url);
    return resolveFireflyResponseData(response);
}
