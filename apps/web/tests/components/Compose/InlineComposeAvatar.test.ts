/// @vitest-environment jsdom

import { type SocialSource, Source } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';

function makeProfile(overrides: Partial<Profile> & Pick<Profile, 'source' | 'profileId' | 'handle'>): Profile {
    return {
        profileSource: overrides.source,
        displayName: overrides.handle,
        fullHandle: overrides.handle,
        pfp: 'https://example.com/avatar.png',
        followerCount: 0,
        followingCount: 0,
        status: ProfileStatus.Active,
        verified: false,
        ...overrides,
    };
}

const state = vi.hoisted(() => ({
    firstProfile: null as Profile | null,
    fireflyLensProfile: null as Profile | null,
    profilesBySource: {} as Partial<Record<SocialSource, Profile | null>>,
    currentUid: undefined as string | undefined,
}));

vi.mock('#/components/ProfileAvatar.js', () => ({
    ProfileAvatar: ({ profile }: { profile: Profile }) =>
        createElement('img', { 'data-testid': 'profile-avatar', alt: profile.displayName }),
}));
vi.mock('#/esm/Link.js', () => ({
    Link: ({
        href,
        children,
        className,
        'aria-label': ariaLabel,
    }: {
        href: string;
        children: ReactNode;
        className?: string;
        'aria-label'?: string;
    }) => createElement('a', { href, className, 'aria-label': ariaLabel }, children),
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({
    useCurrentProfileFirstAvailable: () => state.firstProfile,
    useCurrentProfile: (source: SocialSource) => state.profilesBySource[source] ?? null,
}));
vi.mock('#/hooks/useCurrentFireflyAccountUID.js', () => ({
    useCurrentFireflyAccountUID: () => state.currentUid,
}));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: {
        use: {
            currentProfile: () => state.fireflyLensProfile,
        },
    },
}));

const { InlineComposeAvatar } = await import('#/components/Compose/InlineComposeAvatar.js');

afterEach(cleanup);

beforeEach(() => {
    const farcaster = makeProfile({ source: Source.Farcaster, profileId: '42', handle: 'alice', displayName: 'Alice' });
    const lens = makeProfile({ source: Source.Lens, profileId: '0x1', handle: 'bob', displayName: 'Bob' });
    state.firstProfile = farcaster;
    state.fireflyLensProfile = makeProfile({
        source: Source.Lens,
        profileSource: Source.FireflyLens,
        profileId: '0xff',
        handle: 'ff-990000000001',
        displayName: 'Firefly User',
    });
    state.profilesBySource = {
        [Source.Farcaster]: farcaster,
        [Source.Lens]: lens,
        [Source.Bsky]: null,
    };
    state.currentUid = '990000000001';
});

describe('InlineComposeAvatar', () => {
    test('links to the first available social profile by default', () => {
        render(createElement(InlineComposeAvatar));
        const link = screen.getByRole('link', { name: 'Alice' });
        expect(link.getAttribute('href')).toBe('/profile/farcaster/alice');
        expect(link.contains(screen.getByTestId('profile-avatar'))).toBe(true);
    });

    test('links to the requested platform profile when present and falls back otherwise', () => {
        const { rerender } = render(createElement(InlineComposeAvatar, { source: Source.Lens }));
        expect(screen.getByRole('link', { name: 'Bob' }).getAttribute('href')).toBe('/profile/lens/bob');

        rerender(createElement(InlineComposeAvatar, { source: Source.Bsky }));
        expect(screen.getByRole('link', { name: 'Alice' }).getAttribute('href')).toBe('/profile/farcaster/alice');
    });

    test('links to the user Lens profile when lens is set', () => {
        render(createElement(InlineComposeAvatar, { lens: true }));
        expect(screen.getByRole('link', { name: 'Bob' }).getAttribute('href')).toBe('/profile/lens/bob');
    });

    test('links a Firefly Lens avatar to the Firefly profile when uid is available', () => {
        render(createElement(InlineComposeAvatar, { fireflyLens: true }));
        expect(screen.getByRole('link', { name: 'Firefly User' }).getAttribute('href')).toBe(
            '/profile/firefly/990000000001',
        );
    });

    test('falls back to the Lens profile URL when fireflyLens is set without a Firefly uid', () => {
        state.currentUid = undefined;
        render(createElement(InlineComposeAvatar, { fireflyLens: true }));
        expect(screen.getByRole('link', { name: 'Firefly User' }).getAttribute('href')).toBe(
            '/profile/lens/ff-990000000001',
        );
    });

    test('omits the link when linkable is false or when the profile URL is empty', () => {
        const { rerender } = render(createElement(InlineComposeAvatar, { linkable: false }));
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getByTestId('profile-avatar')).toBeTruthy();

        state.profilesBySource[Source.Lens] = makeProfile({
            source: Source.Lens,
            profileId: '0x2',
            handle: '',
            displayName: 'Unnamed',
        });
        rerender(createElement(InlineComposeAvatar, { lens: true }));
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getByTestId('profile-avatar')).toBeTruthy();
    });

    test('falls back to handle for the accessible label and renders nothing without a profile', () => {
        state.firstProfile = makeProfile({
            source: Source.Farcaster,
            profileId: '42',
            handle: 'alice',
            displayName: '',
        });
        const first = render(createElement(InlineComposeAvatar));
        expect(screen.getByRole('link', { name: 'alice' }).getAttribute('href')).toBe('/profile/farcaster/alice');
        first.unmount();

        state.firstProfile = null;
        const { container } = render(createElement(InlineComposeAvatar));
        expect(container.innerHTML).toBe('');
    });
});
