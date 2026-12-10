import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { WalletsFollowStatusResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/** Which of the given wallets the signed-in user follows, in one request. */
export async function getFollowedWallets(addresses: string[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/user/follow/wallet');
    const response = await fireflySessionHolder.fetch<WalletsFollowStatusResponse>(url, {
        method: 'POST',
        body: JSON.stringify({ addresses }),
    });
    const followed = (response.data ?? []).filter((x) => x.is_followed);
    return addresses.filter((address) => followed.some((x) => isSameAddress(x.address, address)));
}
