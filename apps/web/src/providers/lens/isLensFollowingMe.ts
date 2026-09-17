import { SessionType } from '@dimensiondev/enums';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { getLensProfileFriendship } from '#/providers/lens/getLensProfileFriendship.js';

export async function isLensFollowingMe(profileId: string): Promise<boolean> {
    const session = getSessionFromStorage(SessionType.Lens);
    if (!session) return false;

    return (await getLensProfileFriendship(profileId)).isFollowedBack;
}
