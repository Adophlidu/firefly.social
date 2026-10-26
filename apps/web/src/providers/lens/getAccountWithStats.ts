import { NotFoundError } from '@dimensiondev/utils/error';
import type { AccountRequest, AccountStatsRequest } from '@lens-protocol/client';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { fetchLensAccount, fetchLensAccountWithStats } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function normalizeLensFollowCount(value: number | null | undefined) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

async function getAccountWithStats(
    accountRequest: AccountRequest,
    accountStatsRequest: AccountStatsRequest,
): Promise<Profile> {
    const result = await fetchLensAccountWithStats(accountRequest, accountStatsRequest).catch(
        async (error: unknown) => {
            // accountStats rejects a missing account with a GraphQL error instead of null; tell that apart
            // from a real failure so the profile page renders a 404, not the error boundary
            const account = await fetchLensAccount(accountRequest).catch(() => undefined);
            if (account !== null) throw error;
            throw new NotFoundError('Account not found');
        },
    );
    if (!result.account) {
        throw new NotFoundError('Account not found');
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

export const getAccountWithStatsByHandle = (handle: string, namespace?: string) =>
    getAccountWithStats(
        {
            username: { localName: handle, namespace },
        },
        {
            username: { localName: handle, namespace },
        },
    );
