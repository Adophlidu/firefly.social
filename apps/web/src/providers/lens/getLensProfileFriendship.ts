import { fetchLensAccount } from '#/providers/lens/lensProfileApi.js';

export async function getLensProfileFriendship(profileId: string) {
    const account = await fetchLensAccount({ address: profileId as `0x${string}` });
    return {
        isFollowing: account?.operations?.isFollowedByMe === true,
        isFollowedBack: account?.operations?.isFollowingMe === true,
    };
}
