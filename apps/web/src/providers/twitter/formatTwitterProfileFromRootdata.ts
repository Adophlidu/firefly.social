import { Source } from '@dimensiondev/enums';
import { assert } from '@dimensiondev/utils/assert';

import { TWITTER_MENTION_REGEX } from '#/constants/regexp.js';
import type { RootdataPeople } from '#/providers/types/Firefly.js';
import { type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';

export function formatTwitterProfileFromRootdata(user: RootdataPeople): Profile {
    assert(user.people_detail?.people_x_handle, '.people_detail.people_x_handle of rootdata user is required');
    const bio = user.people_detail.introduce || user.people_detail.one_liner;
    return {
        // The backend stopped returning x_id; X profile lookups accept a handle in place of the id.
        profileId: user.people_detail.x_id || user.people_detail.people_x_handle,
        profileSource: Source.Twitter,
        displayName: user.people_name,
        handle: user.people_detail.people_x_handle,
        fullHandle: user.people_name,
        pfp: user.head_img,
        bio,
        bioContext: {
            mentions: [...(user.people_detail.introduce?.matchAll(TWITTER_MENTION_REGEX) ?? [])].map((x) => ({
                source: Source.Twitter,
                id: x[1],
            })),
        },
        followerCount: user.people_detail.followers,
        followingCount: user.people_detail.following,
        status: ProfileStatus.Active,
        verified: true,
        source: Source.Twitter,
    };
}
