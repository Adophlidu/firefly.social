import { SessionType } from '@dimensiondev/enums';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { getLensProfileFriendshipViaSocialApi } from '#/providers/lens/lensSocialApi.js';

export async function isLensFollowingMe(profileId: string): Promise<boolean> {
    const session = getSessionFromStorage(SessionType.Lens);
    if (!session) return false;

    return (await getLensProfileFriendshipViaSocialApi(profileId))?.isFollowedBack ?? false;
}
