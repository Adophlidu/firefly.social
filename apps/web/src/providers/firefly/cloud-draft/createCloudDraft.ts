import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CreateCloudDraftRequest, CreateCloudDraftResponse } from '#/providers/types/CloudDraft.js';
import { settings } from '#/settings/index.js';

export async function createCloudDraft(request: CreateCloudDraftRequest) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/ff_post/cloud_draft');
    const response = await fireflySessionHolder.fetchWithSession<Response<CreateCloudDraftResponse>>(url, {
        method: 'POST',
        body: JSON.stringify(request),
    });
    return resolveFireflyResponseData(response);
}
