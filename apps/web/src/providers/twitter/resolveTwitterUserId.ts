import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';

const NUMERIC_USER_ID = /^\d{1,20}$/;

/**
 * The X user id the OAuth 1.0a credentials belong to, without an API call: `clientId` carries it
 * for header and cookie sessions, and the access token is `<userId>-<random>` (the same fact
 * createTwitterSessionPayloadFromJWT relies on). Null when neither is a numeric id.
 */
export function resolveTwitterUserId(payload: Pick<SessionPayload, 'clientId' | 'accessToken'>) {
    const candidate = payload.clientId || payload.accessToken.split('-')[0];
    return NUMERIC_USER_ID.test(candidate) ? candidate : null;
}
