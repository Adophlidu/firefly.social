import { PageRoute, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { TWITTER_TIMELINE_WHITELIST_UID_SET } from '#/constants/twitterTimelineWhitelist.js';
import { getCurrentAvailableSources } from '#/helpers/getCurrentAvailableSources.js';
import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { resolveSignupNextPath, SIGNUP_NEXT_PARAM } from '#/helpers/signupNextPath.js';
import { logger } from '#/libs/Logger.js';

/**
 * Where /signup sends a signed-in visitor: the `?next=` page the proxy or a login fallback
 * put in the URL, otherwise the Following feed. An X-only account outside the timeline
 * whitelist always goes to Discover, `next` included, since the Following feed would only
 * bounce it back to /signup.
 */
export function getSignupRedirectPath() {
    try {
        const sources = getCurrentAvailableSources();
        if (sources.length === 1 && sources[0] === Source.Twitter) {
            const twitterProfile = getCurrentProfileFromStorage(Source.Twitter);
            if (!twitterProfile?.profileId || !TWITTER_TIMELINE_WHITELIST_UID_SET.has(twitterProfile.profileId))
                return PageRoute.DiscoverPosts;
        }

        const next = resolveSignupNextPath(new URLSearchParams(bom.location?.search).get(SIGNUP_NEXT_PARAM));
        return next ?? PageRoute.FollowingPosts;
    } catch (error) {
        logger.error('Failed to get signup redirect path', error);
        return PageRoute.FollowingPosts;
    }
}
