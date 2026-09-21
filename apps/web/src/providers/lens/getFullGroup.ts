import { NotFoundError } from '@dimensiondev/utils/error';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensChannelFromGroup } from '#/providers/lens/formatLensChannel.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { fetchLensGroupWithOwner, fetchLensGroupWithStats } from '#/providers/lens/lensGroupApi.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function getGroupWithMemberCount(groupId: string): Promise<Channel> {
    const groupAddress = safeEvmAddress(groupId);
    const result = await fetchLensGroupWithStats(groupAddress);
    if (!result.group) throw new NotFoundError('Group not found');

    const { group, groupStats } = result;

    return {
        ...formatLensChannelFromGroup(group),
        followerCount: groupStats?.totalMembers || 0,
    };
}

export async function getGroupWithOwner(groupId: string, groupOwner: string): Promise<Channel> {
    const groupAddress = safeEvmAddress(groupId);
    const result = await fetchLensGroupWithOwner(groupAddress, safeEvmAddress(groupOwner));
    if (!result.group) {
        throw new NotFoundError('Group not found');
    }

    const { group, groupStats, account } = result;

    return {
        ...formatLensChannelFromGroup(group),
        followerCount: groupStats?.totalMembers || 0,
        lead: account ? formatLensProfileV3(account) : undefined,
    };
}
