import { SEVEN_DAYS } from '@dimensiondev/constants/static';

import { getLensAuthenticatedAddress } from '#/providers/lens/lensAuthenticationApi.js';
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

export function createLensSession(profileId: string, session: LensSession) {
    return createLensSessionFromCredentials(profileId, {
        accessToken: session.token,
        refreshToken: session.refreshToken,
        idToken: session.identityToken,
        address: getLensAuthenticatedAddress(session.identityToken),
    });
}
