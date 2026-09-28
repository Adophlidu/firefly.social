import { SITE_URL } from '@dimensiondev/envs/web';
import { bom } from '@dimensiondev/utils/bom';
import urlcat from 'urlcat';

import { resolveSignupNextPath, SIGNUP_NEXT_PARAM } from '#/helpers/signupNextPath.js';

/**
 * The page that finishes a same-device app login. It carries the session and otp itself, so
 * it completes the login in whichever browser the app hands it back to. `?next=` is where the
 * visitor goes afterwards: the `next` the signup page was opened with, otherwise the page the
 * login modal was opened on (never /signup itself).
 */
export function resolveScanCallbackURL(session: string, otp: string) {
    const location = bom.location;
    const next =
        resolveSignupNextPath(new URLSearchParams(location?.search).get(SIGNUP_NEXT_PARAM)) ??
        resolveSignupNextPath(location ? `${location.pathname}${location.search}` : undefined);
    return urlcat(location?.origin ?? SITE_URL, '/redirect/login/scan/:session/:otp', {
        session,
        otp,
        [SIGNUP_NEXT_PARAM]: next,
    });
}
