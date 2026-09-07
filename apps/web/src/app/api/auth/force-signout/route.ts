import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { cookies } from 'next/headers.js';

import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';

/**
 * Matches `twitterToken` and every NextAuth cookie, with or without the
 * `__Secure-` / `__Host-` prefix the framework adds in secure contexts
 * (`session-token`, its `.0` / `.1` chunks, `callback-url`, `csrf-token`, …).
 */
function isAuthCookie(name: string): boolean {
    if (name === 'twitterToken') return true;
    return name.replace(/^(?:__Secure-|__Host-)/, '').startsWith('next-auth.');
}

function expireCookie(name: string): string {
    // `__Secure-` / `__Host-` names are only accepted with Secure, and every
    // cookie we clear here is set with Path=/ + HttpOnly, so mirror that.
    return `${name}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly`;
}

/**
 * Bounded, no-upstream teardown of the NextAuth / X auth cookies. Used both by
 * an explicit X logout and by recovery when a stale session (e.g. tokens minted
 * under a rotated X app key) can't be resumed. Unlike NextAuth's `signOut()`
 * this issues no request of its own, so it cannot stall.
 */
export const POST = compose(withRequestErrorHandler({ throwError: false }), async () => {
    const jar = await cookies();
    const headers = new Headers();

    for (const { name } of jar.getAll()) {
        if (isAuthCookie(name)) headers.append('Set-Cookie', expireCookie(name));
    }

    return createSuccessResponseJson(null, { headers });
});
