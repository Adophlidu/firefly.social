import { type RestrictionType, Source } from '@dimensiondev/enums';

import { SOCIAL_API_URL } from '#/constants/socialApi.js';
import { fetch } from '#/helpers/fetch.js';
import { updateCurrentSessionToStorage } from '#/helpers/updateCurrentSessionToStorage.js';
import { ensureLensSessionIsValid } from '#/providers/lens/ensureLensSessionIsValid.js';
import { formatLensPostRules } from '#/providers/lens/formatLensPostRules.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import type { ProfileEditable } from '#/providers/types/SocialMedia.js';

interface LensSocialApiPostOptions {
    feed?: string;
    rules?: ReturnType<typeof formatLensPostRules>;
}

interface LensSocialApiResponse {
    success: boolean;
    data?: {
        postId?: string;
        liked?: boolean;
        unliked?: boolean;
        bookmarked?: boolean;
        unbookmarked?: boolean;
        mirrored?: boolean;
        followed?: boolean;
        unfollowed?: boolean;
        blocked?: boolean;
        unblocked?: boolean;
        muted?: boolean;
        unmuted?: boolean;
        reported?: boolean;
        updated?: boolean;
    };
    error?: { message?: string };
}

type LensProfileAction = 'follow' | 'block' | 'mute' | 'report';

function encodePlatformToken(accessToken: string): string {
    return btoa(JSON.stringify({ accessToken }));
}

async function getValidLensSession(): Promise<LensSession> {
    const session = lensSessionHolder.sessionRequired;
    const validSession = await ensureLensSessionIsValid(session);
    if (validSession !== session) {
        updateCurrentSessionToStorage(Source.Lens, validSession);
        await lensSessionHolder.resumeSession(validSession);
    }
    return validSession;
}

async function createLensPost(
    path: string,
    content: string,
    options: LensSocialApiPostOptions = {},
): Promise<{ postId: string }> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/posts/lens${path}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Platform-Token': encodePlatformToken(session.token),
            },
            body: JSON.stringify({
                content,
                ...(options.feed ? { feed: options.feed } : {}),
                ...(options.rules ? { rules: options.rules } : {}),
            }),
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse;
    if (!response.ok || !payload.success || !payload.data?.postId) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return { postId: payload.data.postId };
}

async function requestLensPostAction(path: string, method: 'DELETE' | 'POST'): Promise<LensSocialApiResponse['data']> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/posts/lens${path}`,
        {
            method,
            headers: {
                'X-Platform-Token': encodePlatformToken(session.token),
            },
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse;
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return payload.data;
}

async function requestLensProfileAction(
    profileId: string,
    action: LensProfileAction,
    method: 'DELETE' | 'POST',
): Promise<LensSocialApiResponse['data']> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/profiles/lens/${encodeURIComponent(profileId)}/${action}`,
        {
            method,
            headers: {
                'X-Platform-Token': encodePlatformToken(session.token),
            },
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse;
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return payload.data;
}

async function getLensProfileFriendship(
    profileId: string,
): Promise<{ isFollowing: boolean; isFollowedBack: boolean } | null> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/profiles/lens/${encodeURIComponent(profileId)}/friendship`,
        {
            headers: {
                'X-Platform-Token': encodePlatformToken(session.token),
            },
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse & {
        data?: { isFollowing?: boolean; isFollowedBack?: boolean };
    };
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return payload.data
        ? {
              isFollowing: payload.data.isFollowing === true,
              isFollowedBack: payload.data.isFollowedBack === true,
          }
        : null;
}

export function publishLensPostViaSocialApi(
    contentUri: string,
    restrictions?: RestrictionType[],
    feed?: string,
): Promise<{ postId: string }> {
    return createLensPost('', contentUri, {
        feed,
        rules: formatLensPostRules(restrictions),
    });
}

export function commentLensPostViaSocialApi(
    postId: string,
    content: string,
    feed?: string,
): Promise<{ postId: string }> {
    return createLensPost(`/${encodeURIComponent(postId)}/comment`, content, { feed });
}

export function quoteLensPostViaSocialApi(
    postId: string,
    content: string,
    restrictions?: RestrictionType[],
    feed?: string,
): Promise<{ postId: string }> {
    return createLensPost(`/${encodeURIComponent(postId)}/quote`, content, {
        feed,
        rules: formatLensPostRules(restrictions),
    });
}

export async function likeLensPostViaSocialApi(postId: string): Promise<void> {
    await requestLensPostAction(`/${encodeURIComponent(postId)}/like`, 'POST');
}

export async function unlikeLensPostViaSocialApi(postId: string): Promise<void> {
    await requestLensPostAction(`/${encodeURIComponent(postId)}/like`, 'DELETE');
}

export async function bookmarkLensPostViaSocialApi(postId: string): Promise<boolean> {
    await requestLensPostAction(`/${encodeURIComponent(postId)}/bookmark`, 'POST');
    return true;
}

export async function unbookmarkLensPostViaSocialApi(postId: string): Promise<boolean> {
    await requestLensPostAction(`/${encodeURIComponent(postId)}/bookmark`, 'DELETE');
    return true;
}

export async function mirrorLensPostViaSocialApi(postId: string): Promise<string> {
    const data = await requestLensPostAction(`/${encodeURIComponent(postId)}/mirror`, 'POST');
    return data?.postId ?? postId;
}

export async function unmirrorLensPostViaSocialApi(postId: string): Promise<void> {
    await requestLensPostAction(`/${encodeURIComponent(postId)}/mirror`, 'DELETE');
}

export async function followLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'follow', 'POST');
    return data?.followed ?? true;
}

export function getLensProfileFriendshipViaSocialApi(
    profileId: string,
): Promise<{ isFollowing: boolean; isFollowedBack: boolean } | null> {
    return getLensProfileFriendship(profileId);
}

export async function unfollowLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'follow', 'DELETE');
    return data?.unfollowed ?? true;
}

export async function muteLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'mute', 'POST');
    if (data?.muted !== true) throw new Error('Lens Social API failed to mute profile');
    return true;
}

export async function blockLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'block', 'POST');
    return data?.blocked ?? true;
}

export async function unblockLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'block', 'DELETE');
    return data?.unblocked ?? true;
}

export async function unmuteLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'mute', 'DELETE');
    if (data?.unmuted !== true) throw new Error('Lens Social API failed to unmute profile');
    return true;
}

export async function reportLensProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await requestLensProfileAction(profileId, 'report', 'POST');
    return data?.reported ?? true;
}

export async function updateLensProfileViaSocialApi(profile: ProfileEditable): Promise<boolean> {
    const session = await getValidLensSession();
    const response = await fetch(
        `${SOCIAL_API_URL}/v1/profiles/lens/me`,
        {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Platform-Token': encodePlatformToken(session.token),
            },
            body: JSON.stringify(profile),
        },
        { noStrictOK: true },
    );

    const payload = (await response.json()) as LensSocialApiResponse;
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Lens Social API request failed (${response.status})`);
    }

    return payload.data?.updated ?? true;
}
