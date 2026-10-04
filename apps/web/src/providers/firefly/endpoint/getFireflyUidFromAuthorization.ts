import { UnauthorizedError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { resolveFireflyAccountUid } from '#/helpers/chatInvites.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import type { GetAllConnectionsResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Resolve the Firefly UID behind an `Authorization: Bearer <token>` header.
 * The Firefly backend validates the token, so the UID cannot be spoofed.
 */
export async function getFireflyUidFromAuthorization(authorization: string | null) {
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedError('Missing Firefly token.');

    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/accountConnection');
    const response = await fetchJson<GetAllConnectionsResponse>(
        url,
        { headers: { Authorization: authorization } },
        { noStrictOK: true },
    ).catch(() => null);

    const uid = resolveFireflyAccountUid(response?.data?.account);
    if (!uid) throw new UnauthorizedError('Invalid Firefly token.');
    return uid;
}
