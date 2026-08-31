import { Source } from '@dimensiondev/enums';

import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { convertTwitterAvatar } from '#/providers/twitter/formatTwitterProfile.js';
import type { KooUrlEntity, KooUser } from '#/providers/types/Koo.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function expandUrls(text: string | undefined, urls: KooUrlEntity[] | undefined): string | undefined {
    if (!text) return text;
    return (urls ?? []).reduce((acc, url) => {
        if (!url.url || !url.expanded_url) return acc;
        return acc.replace(url.url, url.expanded_url);
    }, text);
}

export function formatTwitterProfileFromKoo(user: KooUser): Profile {
    const { legacy } = user;
    const handle = user.core?.screen_name || legacy?.screen_name || '';
    const displayName = user.core?.name || legacy?.name || handle;
    const avatar = user.avatar?.image_url || legacy?.profile_image_url_https || '';
    const following = user.relationship_perspectives?.following ?? legacy?.following;
    const followedBy = user.relationship_perspectives?.followed_by ?? legacy?.followed_by;
    const blocking = user.relationship_perspectives?.blocking ?? legacy?.blocking;
    const muting = user.relationship_perspectives?.muting ?? legacy?.muting;

    return {
        ...createDummyProfile(Source.Twitter),
        profileId: user.rest_id,
        handle,
        fullHandle: handle,
        displayName,
        pfp: avatar ? convertTwitterAvatar(avatar) : '',
        bio: expandUrls(legacy?.description, legacy?.entities?.description?.urls),
        followerCount: legacy?.followers_count ?? 0,
        followingCount: legacy?.friends_count ?? 0,
        verified: user.is_blue_verified ?? legacy?.verified ?? false,
        protected: user.privacy?.protected ?? legacy?.protected,
        website: legacy?.entities?.url?.urls?.[0]?.expanded_url || legacy?.url || undefined,
        location: user.location?.location || legacy?.location || undefined,
        viewerContext: {
            following,
            followedBy,
            blocking,
            muting,
        },
    };
}
