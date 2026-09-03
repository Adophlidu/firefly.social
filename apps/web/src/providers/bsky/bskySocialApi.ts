import { Source } from '@dimensiondev/enums';

import { SOCIAL_API_URL } from '#/constants/socialApi.js';
import { fetch } from '#/helpers/fetch.js';
import { updateCurrentSessionToStorage } from '#/helpers/updateCurrentSessionToStorage.js';
import { PostAtUri } from '#/providers/bsky/AtUri.js';
import { ensureBskySessionIsValid } from '#/providers/bsky/ensureBskySessionIsValid.js';
import type { BskySession } from '#/providers/bsky/Session.js';
import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';

interface BskySocialApiResponse {
    success: boolean;
    data?: {
        liked?: boolean;
        unliked?: boolean;
        mirrored?: boolean;
        unmirrored?: boolean;
        followed?: boolean;
        unfollowed?: boolean;
        postId?: string;
    };
    error?: { message?: string };
}

async function getValidBskySession(): Promise<BskySession> {
    const session = bskySessionHolder.sessionRequired;
    const validSession = await ensureBskySessionIsValid(session);
    if (
        validSession.sessionPayload.accessJwt !== session.sessionPayload.accessJwt ||
        validSession.sessionPayload.refreshJwt !== session.sessionPayload.refreshJwt
    ) {
        updateCurrentSessionToStorage(Source.Bsky, validSession);
        await bskySessionHolder.resumeSession(validSession);
    }
    return validSession;
}

function encodePlatformToken(session: BskySession): string {
    return btoa(
        JSON.stringify({
            accessJwt: session.sessionPayload.accessJwt,
            did: session.did,
        }),
    );
}

async function requestBskyAction(
    path: string,
    method: 'DELETE' | 'POST',
): Promise<NonNullable<BskySocialApiResponse['data']>> {
    const session = await getValidBskySession();
    const response = await fetch(
        `${SOCIAL_API_URL}${path}`,
        {
            method,
            headers: {
                'X-Platform-Token': encodePlatformToken(session),
            },
        },
        { noStrictOK: true },
    );
    const payload = (await response.json()) as BskySocialApiResponse;
    if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message || `Bsky Social API request failed (${response.status})`);
    }
    return payload.data ?? {};
}

function postAction(postId: string, action: 'like' | 'mirror', method: 'DELETE' | 'POST') {
    const postUri = PostAtUri.fromId(postId).toUri();
    return requestBskyAction(`/v1/posts/bsky/${encodeURIComponent(postUri)}/${action}`, method);
}

function profileAction(profileId: string, method: 'DELETE' | 'POST') {
    return requestBskyAction(`/v1/profiles/bsky/${encodeURIComponent(profileId)}/follow`, method);
}

export async function likeBskyPostViaSocialApi(postId: string): Promise<void> {
    const data = await postAction(postId, 'like', 'POST');
    if (data.liked !== true) throw new Error('Bsky Social API failed to like post');
}

export async function unlikeBskyPostViaSocialApi(postId: string): Promise<void> {
    const data = await postAction(postId, 'like', 'DELETE');
    if (data.unliked !== true) throw new Error('Bsky Social API failed to unlike post');
}

export async function mirrorBskyPostViaSocialApi(postId: string): Promise<string> {
    const data = await postAction(postId, 'mirror', 'POST');
    if (data.mirrored !== true || !data.postId) throw new Error('Bsky Social API failed to mirror post');
    return data.postId;
}

export async function unmirrorBskyPostViaSocialApi(postId: string): Promise<void> {
    const data = await postAction(postId, 'mirror', 'DELETE');
    if (data.unmirrored !== true) throw new Error('Bsky Social API failed to unmirror post');
}

export async function followBskyProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await profileAction(profileId, 'POST');
    if (data.followed !== true) throw new Error('Bsky Social API failed to follow profile');
    return true;
}

export async function unfollowBskyProfileViaSocialApi(profileId: string): Promise<boolean> {
    const data = await profileAction(profileId, 'DELETE');
    if (data.unfollowed !== true) throw new Error('Bsky Social API failed to unfollow profile');
    return true;
}
