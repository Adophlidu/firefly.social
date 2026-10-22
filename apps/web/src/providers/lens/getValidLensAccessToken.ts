import { SessionType, Source } from '@dimensiondev/enums';

import { SessionExpiredError } from '#/constants/error.js';
import { getJwtExpiresAt } from '#/helpers/getJwtExpiresAt.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { refreshLensAccessToken } from '#/providers/lens/lensGraphQL.js';

// Refresh a little before the 10-minute Lens access token actually expires, so it is still valid
// when the Orb request lands.
const EXPIRY_MARGIN_MS = 60 * 1000;

/**
 * The Lens access token for requests that bypass the Lens SDK (e.g. Orb's poll API).
 *
 * Nothing refreshes the stored token until a Lens request fails, so it is often already expired.
 * Refresh it when it expires within the margin, through the single-flight refresh queryLensGraphQL
 * uses, so it shares one refresh with concurrent Lens GraphQL requests instead of spending the
 * refresh token twice.
 */
export async function getValidLensAccessToken(): Promise<string> {
    const accessToken = getSessionFromStorage(SessionType.Lens)?.token;
    if (!accessToken) throw new Error('No lens access token.');

    const expiresAt = getJwtExpiresAt(accessToken);
    if (!expiresAt || Date.now() < expiresAt - EXPIRY_MARGIN_MS) return accessToken;

    const refreshed = await refreshLensAccessToken();
    if (!refreshed?.accessToken) throw new SessionExpiredError(Source.Lens);
    return refreshed.accessToken;
}
