import { FireflyAuthClient } from '@dimensiondev/auth';

import { HOTPOT_API_ROOT } from '#/lib/apiRoot.js';

/**
 * Reads the shared `firefly-state` localStorage session used across every
 * firefly.social/* sub-site on the same origin. Inside the Firefly app WebView
 * (`auto` detects the native bridge) the token comes from the app instead;
 * in a browser or iframe it stays web-mode. Tokens rotate against the backend this build calls
 * (the default root is production, so a dev build could never refresh its session).
 */
export const fireflyAuthClient = new FireflyAuthClient({ mode: 'auto', fireflyRootUrl: HOTPOT_API_ROOT });

/**
 * Resolves the current bearer header, or `{}` when signed out. Never gates
 * the caller — an unauthenticated request is the backend's call to make.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
    const token = await fireflyAuthClient.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}
