// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Source } from '@dimensiondev/enums';

import { ProfileLink } from '#/components/Notification/ProfileLink.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

vi.mock('#/components/Profile/ProfileTippy.js', () => ({
    ProfileTippy: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href, className }: { children: ReactNode; href: string; className?: string }) =>
        createElement('a', { href, className }, children),
}));

function makeProfile(overrides: Partial<Profile>): Profile {
    return { ...createDummyProfile(Source.Farcaster), profileId: '1234', handle: 'alice', ...overrides };
}

describe('ProfileLink', () => {
    afterEach(cleanup);

    test('renders the display name', () => {
        render(createElement(ProfileLink, { profile: makeProfile({ displayName: ' Alice ' }) }));
        expect(screen.getByRole('link').textContent).toBe('Alice');
    });

    test('falls back to the handle when the display name is empty', () => {
        render(createElement(ProfileLink, { profile: makeProfile({ displayName: '  ' }) }));
        expect(screen.getByRole('link').textContent).toBe('alice');
    });

    test('falls back to the handle when the API returned a null display name', () => {
        // Farcaster accounts without a display name come back as null from the API
        render(createElement(ProfileLink, { profile: makeProfile({ displayName: null as never }) }));
        expect(screen.getByRole('link').textContent).toBe('alice');
    });
});
