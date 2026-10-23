import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { PolymarketHolder, PolymarketResponse } from '@dimensiondev/polymarket/types';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import { POLYMARKET_DATA_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

interface Options {
    ids: string[];
    limit?: number;
    minBalance?: number;
    signal?: AbortSignal;
}

interface HolderV2 {
    proxy_wallet: string;
    bio: string;
    token_id: string;
    pseudonym: string;
    amount: number;
    display_username_public: boolean;
    outcome_index: number;
    name: string;
    profile_image: string;
    profile_image_optimized: string;
    verified: boolean;
}

type TopHoldersV2Response = PolymarketResponse<{
    data: Array<{
        token_id: string;
        holders: HolderV2[];
    }>;
}>;

function toHolder(holder: HolderV2): PolymarketHolder {
    return {
        proxyWallet: holder.proxy_wallet,
        bio: holder.bio,
        asset: holder.token_id,
        pseudonym: holder.pseudonym,
        amount: holder.amount,
        displayUsernamePublic: holder.display_username_public,
        outcomeIndex: holder.outcome_index,
        name: holder.name,
        profileImage: holder.profile_image,
        profileImageOptimized: holder.profile_image_optimized,
        verified: holder.verified,
    };
}

export async function getTopHolders({ ids, limit, minBalance, signal }: Options) {
    const url = urlcat(POLYMARKET_DATA_API_DOMAIN, '/v2/holders', {
        condition: ids.join(','),
        limit,
        min_balance: minBalance,
    });
    const response = await fetchJson<TopHoldersV2Response | null>(url, { signal });
    if (!response) return [];

    return resolvePolymarketResponse(response).data.map((x) => ({
        token: x.token_id,
        holders: x.holders.map(toHolder),
    }));
}
