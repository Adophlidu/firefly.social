import { PageRoute, type SignupStep } from '@dimensiondev/enums';

export const SIGNUP_NEXT_PARAM = 'next';
export const SIGNUP_STEP_PARAM = 'step';
/** `?more=1`: the sign-in step's "More social options" list is open; travels through OAuth redirects */
export const SIGNUP_MORE_SOCIAL_PARAM = 'more';

/**
 * The page to return to after signing up, from a `?next=` value. Only a same-origin path is
 * accepted: no scheme, no `//host`, no backslash tricks, no control characters, and never
 * /signup itself. Anything else yields `undefined` so the caller falls back to its default.
 */
export function resolveSignupNextPath(value: string | null | undefined): string | undefined {
    if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return;
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u001f\u007f]/.test(value)) return;
    if (
        value === PageRoute.Signup ||
        value.startsWith(`${PageRoute.Signup}?`) ||
        value.startsWith(`${PageRoute.Signup}/`)
    ) {
        return;
    }
    return value;
}

/**
 * `/signup`, carrying the page to return to when there is a valid one, and the step to open
 * when the caller wants to skip the welcome screen.
 */
export function buildSignupPath(next?: string | null, step?: SignupStep) {
    const params: string[] = [];
    if (step) params.push(`${SIGNUP_STEP_PARAM}=${step}`);
    const resolved = resolveSignupNextPath(next);
    if (resolved) params.push(`${SIGNUP_NEXT_PARAM}=${encodeURIComponent(resolved)}`);
    return params.length ? `${PageRoute.Signup}?${params.join('&')}` : PageRoute.Signup;
}
