import urlcat from 'urlcat';

import { formatFireflyConnections } from '#/helpers/formatFireflyConnections.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { GetAllConnectionsResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getAllConnections(signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/accountConnection');
    const response = await fireflySessionHolder.fetchWithSession<GetAllConnectionsResponse>(url, { signal });
    return formatFireflyConnections(response);
}
