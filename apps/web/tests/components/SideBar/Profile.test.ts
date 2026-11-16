import { Source } from '@dimensiondev/enums';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { Profile } from '#/components/SideBar/Profile.js';

const { profileState } = vi.hoisted(() => ({
    profileState: {
        pathname: '/profile',
        profiles: [] as Array<{ identity: { source: string; id: string }; handle: string }>,
    },
}));

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('@dimensiondev/ui/BaseMenuItem', () => ({
    BaseMenuItem: ({ isSelected, icon }: { isSelected: boolean; icon: ReactNode }) =>
        createElement('a', { 'aria-current': isSelected ? 'page' : undefined }, icon),
}));
vi.mock('#/components/SideBar/MenuIcon.js', () => ({
    MenuIcon: ({ isSelected }: { isSelected: boolean }) =>
        createElement('svg', { 'data-variant': isSelected ? 'filled' : 'outline' }),
}));
vi.mock('#/components/Link.js', () => ({ Link: () => null }));
vi.mock('next/navigation.js', () => ({
    usePathname: () => profileState.pathname,
}));
vi.mock('#/hooks/useAllConnectionsFormattedWithProfiles.js', () => ({
    useAllConnectionsFormattedWithProfiles: () => ({ data: undefined }),
}));
vi.mock('#/hooks/useCurrentFireflyProfiles.js', () => ({
    useCurrentFireflyProfilesAll: () => profileState.profiles,
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({
    useCurrentProfileFirstAvailable: () => null,
}));

function renderAt(pathname: string) {
    profileState.pathname = pathname;
    return renderToStaticMarkup(createElement(Profile, { collapsed: false }));
}

afterEach(() => {
    profileState.pathname = '/profile';
    profileState.profiles = [];
});

describe('SideBar Profile', () => {
    // Prerendered pages are server-rendered under the /{locale}/... route the proxy rewrites to,
    // so usePathname() is locale-prefixed during SSR and bare after hydration.
    test.each([
        ['/profile', '/zh-Hans/profile'],
        ['/profile', '/en/profile'],
        ['/profile/farcaster', '/en/profile/farcaster'],
    ])('signed out: selects Profile on %s and its prerendered %s alike', (clientPathname, ssrPathname) => {
        const clientHtml = renderAt(clientPathname);

        expect(clientHtml).toContain('aria-current="page"');
        expect(renderAt(ssrPathname)).toBe(clientHtml);
    });

    test.each(['/settings', '/en/settings'])('signed out: does not select Profile on %s', (pathname) => {
        expect(renderAt(pathname)).not.toContain('aria-current');
    });

    test.each(['/profile/farcaster/alice', '/en/profile/farcaster/alice'])(
        'signed in: selects Profile on the own profile at %s',
        (pathname) => {
            profileState.profiles = [{ identity: { source: Source.Farcaster, id: '1' }, handle: 'alice' }];

            expect(renderAt(pathname)).toContain('aria-current="page"');
        },
    );

    test.each(['/profile/farcaster/bob', '/zh-Hans/profile/farcaster/bob', '/zh-Hans/profile'])(
        'signed in: does not select Profile on %s',
        (pathname) => {
            profileState.profiles = [{ identity: { source: Source.Farcaster, id: '1' }, handle: 'alice' }];

            expect(renderAt(pathname)).not.toContain('aria-current');
        },
    );
});
