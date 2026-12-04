import type { UserV2 } from 'twitter-api-v2';

import { TWITTER_HANDLE_REGEX } from '#/constants/regexp.js';
import { formatTwitterProfile } from '#/providers/twitter/formatTwitterProfile.js';
import { resolveTwitterResponseData } from '#/providers/twitter/resolveTwitterResponseData.js';
import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import type { ResponseJson } from '#/types/utility.js';

/**
 * Batch lookup by handle (max 100). Handles X would reject are skipped, since one invalid entry
 * fails the whole batch; handles that no longer resolve are left out of the result.
 */
export async function getProfilesByHandlesFromOfficial(handles: string[]): Promise<Profile[]> {
    const usernames = handles.filter((x) => TWITTER_HANDLE_REGEX.test(x));
    if (!usernames.length) return [];
    const response = await twitterSessionHolder.fetch<ResponseJson<UserV2[]>>('/api/twitter/users', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            usernames,
        }),
    });
    const data = resolveTwitterResponseData(response);
    if (!data?.length) return [];

    return data.map(formatTwitterProfile);
}
