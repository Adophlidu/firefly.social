import { DEFAULT_SOCIAL_SOURCE } from '@dimensiondev/constants/computed';

import { resolveDiscoverUrl } from '#/helpers/resolveDiscoverUrl.js';
import { resolveFollowingUrl } from '#/helpers/resolveFollowingUrl.js';
import { useIsLoginDiscoverSource } from '#/hooks/useIsLogin.js';

/**
 * The home feed `/` redirects to. Link here instead of `/`: the root only answers with a
 * redirect, which the router cannot cache, so a visible link to it re-prefetches on every page.
 */
export function useHomeUrl() {
    const isLogin = useIsLoginDiscoverSource();
    return isLogin ? resolveFollowingUrl(DEFAULT_SOCIAL_SOURCE) : resolveDiscoverUrl(DEFAULT_SOCIAL_SOURCE);
}
