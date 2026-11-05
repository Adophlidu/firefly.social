/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { RelevantPeopleCard } from '#/components/ProfileRightSidebar/RelevantPeopleCard.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const openLoginModal = vi.hoisted(() => vi.fn());

vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModal }));
// the shared Avatar reads prefers-color-scheme
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useMediaQuery: () => false }));
vi.mock('#/components/Markup/BioMarkup.js', () => ({
    BioMarkup: ({ children }: { children: string }) => <p data-testid="bio">{children}</p>,
}));

const profile = {
    profileId: '1',
    displayName: 'Mask Network',
    handle: 'masknetwork',
    pfp: 'https://example.com/a.png',
    bio: 'Building decentralised social since 2017.',
    source: Source.Farcaster,
} as Profile;

describe('RelevantPeopleCard', () => {
    afterEach(() => {
        cleanup();
        openLoginModal.mockReset();
    });

    test('shows the name, handle and bio of the viewed profile', () => {
        const { getByText, getByTestId } = render(<RelevantPeopleCard profile={profile} />);
        expect(getByText('Mask Network')).not.toBeNull();
        expect(getByText('@masknetwork')).not.toBeNull();
        expect(getByTestId('bio').textContent).toBe(profile.bio);
    });

    test('Follow opens the login modal in place for the profile source', () => {
        const { getByRole } = render(<RelevantPeopleCard profile={profile} />);
        fireEvent.click(getByRole('button', { name: 'Follow' }));
        expect(openLoginModal).toHaveBeenCalledWith({ source: Source.Farcaster });
    });

    test('omits the bio when the profile has none', () => {
        const { queryByTestId } = render(<RelevantPeopleCard profile={{ ...profile, bio: undefined }} />);
        expect(queryByTestId('bio')).toBeNull();
    });
});
