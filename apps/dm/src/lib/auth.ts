import { FireflyAuthClient } from '@dimensiondev/auth';

import { getFireflyRootUrl } from '#/lib/fireflyApiRoot.js';

/**
 * Reads the shared `firefly-state` localStorage session used across every firefly.social/* sub-site
 * on the same origin — the same session apps/web signs media-upload tokens with — with web-mode
 * token maintenance. Tokens rotate against the API apps/web signed in with.
 */
const fireflyAuthClient = new FireflyAuthClient({ mode: 'web', fireflyRootUrl: getFireflyRootUrl });

/**
 * The current bearer header, or `{}` when signed out. Never gates the caller — an unauthenticated
 * request is the backend's call to make.
 */
export async function getFireflyAuthHeaders(): Promise<Record<string, string>> {
    const token = await fireflyAuthClient.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}
