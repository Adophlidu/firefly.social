import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';

import { fetchJson } from '#/helpers/fetchJson.js';
import { getValidLensAccessToken } from '#/providers/lens/getValidLensAccessToken.js';
import type { VoteResult } from '#/providers/orb/type.js';
import type { ResponseJson } from '#/types/utility.js';

export async function vote(postId: string, pollOptions: number[]) {
    const accessToken = await getValidLensAccessToken();

    const response = await fetchJson<ResponseJson<VoteResult>>('/api/orb/poll/vote', {
        method: 'POST',
        body: JSON.stringify({
            postId,
            pollOptions,
        }),
        headers: {
            'x-access-token': `Bearer ${accessToken}`,
        },
    });
    return resolveResponseData(response, 'Failed to get poll.');
}
