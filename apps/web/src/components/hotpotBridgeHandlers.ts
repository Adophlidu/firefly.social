import { Source } from '@dimensiondev/enums';
import type {
    IframeBridgeMethod,
    IframeBridgeRequestArguments,
    IframeBridgeResponseResult,
} from '@dimensiondev/iframe-bridge';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { twitterSocialMediaProxy } from '#/providers/twitter/SocialMedia.js';

export async function handleRepostTwitter({
    tweetId,
}: IframeBridgeRequestArguments[IframeBridgeMethod.REPOST_TWITTER]): Promise<
    IframeBridgeResponseResult[IframeBridgeMethod.REPOST_TWITTER]
> {
    if (typeof tweetId !== 'string' || !/^[1-9]\d{0,19}$/.test(tweetId)) {
        throw new Error('Invalid Twitter post ID');
    }
    if (!getProfileState(Source.Twitter).currentProfile) {
        openLoginModalWithGuard({ source: Source.Twitter });
        return null;
    }

    await twitterSocialMediaProxy.mirrorPost(tweetId);
    return { reposted: true };
}
