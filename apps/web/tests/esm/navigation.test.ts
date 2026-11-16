import { describe, expect, test, vi } from 'vitest';

import { usePathname } from '#/esm/navigation.js';

const { navigationState } = vi.hoisted(() => ({
    navigationState: { pathname: '/' },
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => navigationState.pathname,
}));

describe('usePathname', () => {
    test.each([
        { pathname: '/explore/prediction/trending', expected: '/explore/prediction/trending' },
        // Prerendered pages are server-rendered under the locale route the proxy rewrites to.
        { pathname: '/zh-Hans/explore/prediction/trending', expected: '/explore/prediction/trending' },
        { pathname: '/en/settings/general', expected: '/settings/general' },
        { pathname: '/en', expected: '/' },
        { pathname: '/', expected: '/' },
        // Only a real locale segment is stripped.
        { pathname: '/enterprise/foo', expected: '/enterprise/foo' },
    ])('returns $expected for $pathname', ({ pathname, expected }) => {
        navigationState.pathname = pathname;

        expect(usePathname()).toBe(expected);
    });
});
