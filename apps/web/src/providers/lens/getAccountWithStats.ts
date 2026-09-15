import type { AccountRequest, AccountStatsRequest } from '@lens-protocol/client';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { fetchLensAccountWithStats } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function normalizeLensFollowCount(value: number | null | undefined) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

async function getAccountWithStats(
    accountRequest: AccountRequest,
    accountStatsRequest: AccountStatsRequest,
): Promise<Profile> {
    const result = await fetchLensAccountWithStats(accountRequest, accountStatsRequest);
    if (!result.account) {
        throw new Error('Account not found');
    }

    const { account, accountStats } = result;

    return {
        ...formatLensProfileV3(account),
        followerCount: normalizeLensFollowCount(accountStats?.graphFollowStats.followers),
        followingCount: normalizeLensFollowCount(accountStats?.graphFollowStats.following),
    };
}

export const getAccountWithStatsById = (profileId: string) =>
    getAccountWithStats(
        {
            address: safeEvmAddress(profileId),
        },
        {
            account: safeEvmAddress(profileId),
        },
    );

export const getAccountWithStatsByHandle = (handle: string) =>
    getAccountWithStats(
        {
            username: { localName: handle },
        },
        {
            username: { localName: handle },
        },
    );
