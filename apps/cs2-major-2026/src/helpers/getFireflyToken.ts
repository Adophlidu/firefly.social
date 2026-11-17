import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

function resolveAuthToken(rawToken: unknown): string {
    if (typeof rawToken === 'string') {
        const token = rawToken.trim();
        if (token && token !== 'undefined' && token !== 'null') {
            return token;
        }
    }

    if (rawToken && typeof rawToken === 'object') {
        const token = 'token' in rawToken ? rawToken.token : undefined;
        const accessToken =
            'accessToken' in rawToken
                ? rawToken.accessToken
                : 'access_token' in rawToken
                  ? rawToken.access_token
                  : undefined;

        const resolved = [token, accessToken].find(
            (value): value is string =>
                typeof value === 'string' && value.trim() !== '' && value !== 'undefined' && value !== 'null',
        );

        if (resolved) {
            return resolved;
        }
    }

    throw new Error('Unauthorized');
}

function parseJson<T>(json: string | undefined | null) {
    if (!json) return;

    try {
        return JSON.parse(json) as T;
    } catch {
        return;
    }
}

function resolveFireflyWebToken(currentProfileSession?: string): string | null {
    if (!currentProfileSession) return null;

    const fragments = currentProfileSession.split(':');

    // JWT v3 access token: fragment[6] = base64({accessToken, refreshToken, sessionId}).
    // Primary credential for every user who logged in under JWT v3 — apps/web writes
    // the legacy v1 token in fragment[1] as '' for them, so v3 must be read first.
    // Mirrors apps/web's FireflySessionWeb.getAccessToken. FW-8081.
    if (fragments[6]) {
        const jwt = parseJson<{ accessToken: string }>(atob(fragments[6]));
        if (jwt?.accessToken) return jwt.accessToken;
    }

    // Legacy fallback (pre-v3 sessions): fragment[1] = base64({type, token, profileId, ...}).
    if (fragments[1]) {
        const legacy = parseJson<{ token: string }>(atob(fragments[1]));
        if (legacy?.token) return legacy.token;
    }

    return null;
}

export async function getFireflyToken() {
    if (nativeBridgeProvider.supported) {
        const rawToken = await requestNativeBridge(SupportedMethod.GET_AUTHORIZATION, {});
        return resolveAuthToken(rawToken);
    }

    const fireflyStateString = localStorage.getItem('firefly-state');
    if (!fireflyStateString) throw new Error('No firefly state found in local storage');

    const fireflyState = parseJson<{
        state: {
            currentProfileSession: string;
        };
    }>(fireflyStateString);

    const webToken = resolveFireflyWebToken(fireflyState?.state?.currentProfileSession);

    return resolveAuthToken(webToken);
}
