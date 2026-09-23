import { parseJson } from '@dimensiondev/utils/parseJson';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Response } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function publishMessage<T>(messageJson: unknown) {
    const data = typeof messageJson === 'string' ? parseJson(messageJson) : messageJson;
    if (!data || typeof data !== 'object') throw new Error('Invalid Farcaster message payload.');

    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/message/send');
    const response = await fireflySessionHolder.fetchWithSession<Response<T>>(url, {
        method: 'POST',
        body: JSON.stringify(data),
    });

    return resolveFireflyResponseData(response);
}
