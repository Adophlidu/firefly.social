import { FireflyApiError } from '@dimensiondev/utils/error';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { FetchError } from '#/constants/error.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PrivyUserResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * `PRIVY_REQUESTED_WALLET_NOT_CONNECTED`: the account has no Privy user yet (a 400), which only
 * `/v1/user/create/privy/user` sets up. It means "no wallet", not a failed lookup.
 */
const PRIVY_USER_NOT_CREATED_CODE = 2614;

/** The Privy user behind the Firefly session, with its linked (embedded) wallets; null before it is created. */
export async function getPrivyUser(signal?: AbortSignal) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/privy-api/user');
    try {
        const response = await fireflySessionHolder.fetchWithSession<PrivyUserResponse>(url, { signal });
        return resolveFireflyResponseData(response);
    } catch (error) {
        if (resolveErrorCode(error) === PRIVY_USER_NOT_CREATED_CODE) return null;
        throw error;
    }
}

function resolveErrorCode(error: unknown) {
    if (error instanceof FireflyApiError) return error.code;
    if (error instanceof FetchError) return parseJson<{ code?: number }>(error.text)?.code;
    return undefined;
}
