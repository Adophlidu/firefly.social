import { PageRoute } from '@dimensiondev/enums';

export const SIGNUP_NEXT_PARAM = 'next';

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

/** `/signup`, carrying the page to return to when there is a valid one. */
export function buildSignupPath(next?: string | null) {
    const resolved = resolveSignupNextPath(next);
    if (!resolved) return PageRoute.Signup;
    return `${PageRoute.Signup}?${SIGNUP_NEXT_PARAM}=${encodeURIComponent(resolved)}`;
}
