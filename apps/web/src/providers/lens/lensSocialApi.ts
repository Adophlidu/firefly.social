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
    data?: { postId?: string };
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
