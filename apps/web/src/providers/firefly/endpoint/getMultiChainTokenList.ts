import { EMPTY_LIST } from '@dimensiondev/constants';
import type { TokenAsset } from '@dimensiondev/types/firefly';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { GetMultiChainTokenListResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getMultiChainTokenList(addresses: string[], chains: number[]) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/swap/wallet/asset/muti-chain', {
        chains: chains.join(','),
        addresses: addresses.join(','),
    });
    const response = await fetchJson<GetMultiChainTokenListResponse>(url);
    return (response.data?.data?.tokenAssets ?? EMPTY_LIST) as TokenAsset[];
}
