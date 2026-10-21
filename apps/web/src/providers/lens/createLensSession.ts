import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import type { SessionClient } from '@lens-protocol/client';

import { ensureLensResultSync } from '#/providers/lens/ensureLensResultSync.js';
import { LensSession } from '#/providers/lens/Session.js';

export interface LensSessionCredentials {
    accessToken: string;
    refreshToken: string;
    idToken: string;
    address: string;
}

export function createLensSessionFromCredentials(profileId: string, credentials: LensSessionCredentials) {
    const now = Date.now();
    const { accessToken, refreshToken, idToken, address } = credentials;

    return new LensSession(profileId, accessToken, now, now + SEVEN_DAYS, refreshToken, address, idToken);
}

export function createLensSession(profileId: string, sessionClient: SessionClient) {
    const credentials = ensureLensResultSync(sessionClient.getCredentials());
    if (!credentials) {
        throw new Error('Failed to get lens credentials');
    }

    const authenticated = ensureLensResultSync(sessionClient.getAuthenticatedUser());
    return createLensSessionFromCredentials(profileId, {
        ...credentials,
        address: authenticated.address ?? ETH_ZERO_ADDRESS,
    });
}
