import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { LensSignResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Signs an Orb poll vote transaction (zkSync EIP-712 typed data, as `eth_signTypedData_v4`
 * receives it) with the user's Privy EVM wallet, without a PIN. The backend rejects any other
 * typed data with error 2730.
 */
export async function signOrbVoteTypedData(typedDataJson: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/lens_account/sign-typed-data');
    const response = await fireflySessionHolder.fetchWithSession<LensSignResponse>(url, {
        method: 'POST',
        body: JSON.stringify({ json_str: typedDataJson }),
    });
    return resolveFireflyResponseData(response).signature;
}
