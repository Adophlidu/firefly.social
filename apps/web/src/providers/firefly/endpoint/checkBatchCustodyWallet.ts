import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CheckBatchCustodyWalletResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function checkBatchCustodyWallet(fids: string[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/farcaster_account/checkBatchCustodyWallet', {
        fids: fids.join(','),
        register: true,
    });

    const response = await fireflySessionHolder.fetch<CheckBatchCustodyWalletResponse>(url);
    const data = resolveFireflyResponseData(response);
    return data;
}
