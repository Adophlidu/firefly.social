import type { RestrictionType } from '@dimensiondev/enums';

import { fetch } from '#/helpers/fetch.js';
import { formatLensPostRules } from '#/providers/lens/formatLensPostRules.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';

const LENS_SOCIAL_API_URL = 'https://firefly-graph.r2d2.to';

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
    };
    error?: { message?: string };
}

function encodePlatformToken(accessToken: string): string {
    return btoa(JSON.stringify({ accessToken }));
}

async function createLensPost(
    path: string,
    content: string,
    options: LensSocialApiPostOptions = {},
): Promise<{ postId: string }> {
    const session = lensSessionHolder.sessionRequired;
    const response = await fetch(
        `${LENS_SOCIAL_API_URL}/v1/posts/lens${path}`,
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
    const session = lensSessionHolder.sessionRequired;
    const response = await fetch(
        `${LENS_SOCIAL_API_URL}/v1/posts/lens${path}`,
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

export async function upvoteLensPostViaSocialApi(postId: string): Promise<void> {
    await requestLensPostAction(`/${encodeURIComponent(postId)}/like`, 'POST');
}

export async function unvoteLensPostViaSocialApi(postId: string): Promise<void> {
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
