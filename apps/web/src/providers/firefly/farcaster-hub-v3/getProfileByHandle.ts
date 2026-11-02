import { NotFoundError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { FetchError } from '#/constants/error.js';
import { formatFireflyFarcasterProfile } from '#/providers/farcaster/formatFarcasterChannelFromFirefly.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { FireflyFarcasterProfileResponse } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function getProfileByHandle(handle: string): Promise<Profile> {
    return farcasterSessionHolder.withSession(async (session) => {
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/user/profile', {
            handle,
            sourceFid: session?.profileId,
            needFollowingCount: true,
        });
        try {
            const response = await fireflySessionHolder.fetch<FireflyFarcasterProfileResponse>(url);
            if (!response.data) throw new NotFoundError(`The farcaster profile not found with handle: ${handle}.`);
            return formatFireflyFarcasterProfile(response.data);
        } catch (error) {
            // Hub answers HTTP 404 for a missing handle; map before FetchError escapes the
            // profile loader and becomes an error-boundary digest.
            if (error instanceof FetchError && error.status === 404) {
                throw new NotFoundError(`The farcaster profile not found with handle: ${handle}.`);
            }
            throw error;
        }
    });
}
