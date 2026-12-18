import type { OfficialProfile } from '@dimensiondev/constants/mentions';
import { FireflyPlatform } from '@dimensiondev/enums';

import { campaign } from '#/app/wrapped-2026/campaign.js';
import type { Friend, FriendPlatform } from '#/app/wrapped-2026/services/friends.js';

/** Query key `/v2/wallet/profileinfo` expects for each friend platform. */
const PROFILE_QUERY: Record<FriendPlatform, string> = {
    twitter: 'twitterId',
    lens: 'lensProfileId',
    farcaster: 'fid',
    bsky: 'bskyDid',
};

interface ProfileInfo {
    farcasterProfiles?: Array<{
        fid: number;
        username?: string;
        display_name?: string;
        isDefault?: boolean;
    }>;
    lensProfilesV3?: Array<{
        id: string;
        nameSpace?: string;
        localName: string;
        fullHandle: string;
        isDefault?: boolean;
    }>;
    twitterProfiles?: Array<{ twitter_id: string; handle: string; isDefault?: boolean }>;
    bskyProfiles?: Array<{ did: string; handle?: string; isDefault?: boolean }>;
}

function pickDefault<T extends { isDefault?: boolean }>(items: T[] | undefined): T | undefined {
    if (!items?.length) return undefined;
    return items.find((item) => item.isDefault) ?? items[0];
}

function lensPlatformId(profile: NonNullable<ProfileInfo['lensProfilesV3']>[number]) {
    return !profile.nameSpace || profile.nameSpace === 'lens' ? profile.localName : profile.id;
}

function lensHandle(profile: NonNullable<ProfileInfo['lensProfilesV3']>[number]) {
    return profile.fullHandle.startsWith('lens/') ? profile.localName : profile.fullHandle;
}

function fromFriend(friend: Friend): OfficialProfile {
    return {
        platform_id: friend.id,
        platform: friend.platform as FireflyPlatform,
        handle: friend.handle,
        name: friend.name,
        hit: true,
        score: 0,
    };
}

/** One OfficialProfile per social platform Firefly knows for this identity. */
function fromProfileInfo(info: ProfileInfo): OfficialProfile[] {
    const profiles: OfficialProfile[] = [];

    const farcaster = pickDefault(info.farcasterProfiles);
    if (farcaster?.username) {
        profiles.push({
            platform_id: String(farcaster.fid),
            platform: FireflyPlatform.Farcaster,
            handle: farcaster.username,
            name: farcaster.display_name || farcaster.username,
            hit: true,
            score: 0,
        });
    }

    const lens = pickDefault(info.lensProfilesV3);
    if (lens?.localName) {
        profiles.push({
            platform_id: lensPlatformId(lens),
            platform: FireflyPlatform.Lens,
            handle: lensHandle(lens),
            name: lens.localName,
            hit: true,
            score: 0,
        });
    }

    const twitter = pickDefault(info.twitterProfiles);
    if (twitter?.handle) {
        profiles.push({
            platform_id: twitter.twitter_id,
            platform: FireflyPlatform.Twitter,
            handle: twitter.handle,
            name: twitter.handle,
            hit: true,
            score: 0,
        });
    }

    const bsky = pickDefault(info.bskyProfiles);
    if (bsky?.did || bsky?.handle) {
        const handle = bsky.handle?.replace(/^bsky_/, '') || bsky.did || '';
        profiles.push({
            platform_id: bsky.did || handle,
            platform: FireflyPlatform.Bsky,
            handle,
            name: handle,
            hit: true,
            score: 0,
        });
    }

    return profiles;
}

/**
 * Profiles for a cross-at mention: the friend as picked, plus every other social
 * account Firefly links to the same identity (`/v2/wallet/profileinfo`). Lookup
 * failure keeps the single-platform profile so Compose still opens.
 */
export async function fetchFriendMentionProfiles(friend: Friend, signal?: AbortSignal): Promise<OfficialProfile[]> {
    const own = fromFriend(friend);

    try {
        const info = await campaign.requestFireflyApi<ProfileInfo | null>('/v2/wallet/profileinfo', {
            query: { [PROFILE_QUERY[friend.platform]]: friend.id },
            auth: false,
            allowNullData: true,
            signal,
        });
        if (!info) return [own];

        const related = fromProfileInfo(info);
        if (!related.length) return [own];

        // Keep one row per platform; prefer the profileinfo copy when both exist.
        const byPlatform = new Map<FireflyPlatform, OfficialProfile>();
        byPlatform.set(own.platform, own);
        for (const profile of related) {
            byPlatform.set(profile.platform, profile);
        }
        return [...byPlatform.values()];
    } catch {
        return [own];
    }
}
