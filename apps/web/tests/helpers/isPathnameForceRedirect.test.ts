import { PageRoute } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { isPathnameForceRedirect } from '#/helpers/isPathnameForceRedirect.js';

describe('isPathnameForceRedirect', () => {
    test('does not force signed-out visitors off the following feed', () => {
        expect(isPathnameForceRedirect(PageRoute.FollowingPosts)).toBe(false);
    });

    test('does not force redirect from `/` — it only hops to the public /posts feed', () => {
        expect(isPathnameForceRedirect(PageRoute.Home)).toBe(false);
    });

    test('keeps the public /posts (Discover) feed browsable', () => {
        expect(isPathnameForceRedirect(PageRoute.DiscoverPosts)).toBe(false);
    });

    test('ignores unrelated pathnames', () => {
        expect(isPathnameForceRedirect('/explore')).toBe(false);
    });
});
