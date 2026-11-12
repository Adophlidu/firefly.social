// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { NotFoundError } from '@dimensiondev/utils/error';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Component, createElement, type ReactNode, useContext } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfileContext } from '#/contexts/ProfileContext.js';
import { ProfilePageLayout } from '#/components/Profile/ProfilePageLayout.js';
import { AccountSuspendedError } from '#/constants/error.js';
import type { ProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';
import { type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';

const { getProfileByHandle, getProfileById, isSyncing, currentProfile } = vi.hoisted(() => ({
    getProfileByHandle: vi.fn(),
    getProfileById: vi.fn(),
    isSyncing: vi.fn(),
    currentProfile: vi.fn(),
}));

vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: (source: Source) => ({
        getProfileByHandle: (handle: string) => getProfileByHandle(source, handle),
        getProfileById,
    }),
}));
vi.mock('#/helpers/isSource.js', () => ({
    isSocialSource: (source: Source) => [Source.Farcaster, Source.Lens, Source.Twitter].includes(source),
}));
vi.mock('#/hooks/useAsyncStatus.js', () => ({ useAsyncStatus: isSyncing }));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfile: currentProfile }));
vi.mock('next/navigation.js', () => ({
    notFound: () => {
        throw new Error('route-not-found');
    },
}));
vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: () => 'Loading profile' }));
vi.mock('#/components/Profile/ProfileTopBar.js', () => ({ ProfileTopBar: () => 'Account header' }));
// The hero and switcher read persisted session stores this recovery suite does not set up.
vi.mock('#/components/Profile/ProfileHero.js', () => ({ ProfileHero: () => 'Profile hero' }));
vi.mock('#/components/Profile/ProfileSourceTabs/ProfileAccountSwitcher.js', () => ({
    ProfileAccountSwitcher: () => null,
}));
vi.mock('#/components/Profile/ProfileInfoCard.js', () => ({
    ProfileInfoCard: () => useContext(ProfileContext).refreshedSocialProfile?.displayName,
}));
vi.mock('#/components/SuspendedAccountFallback.js', () => ({ SuspendedAccountFallback: () => 'Suspended' }));
vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: () => 'Sign in required' }));
vi.mock('#/components/ErrorHandler.js', () => ({
    ErrorHandler: ({ reset }: { reset: () => void }) => createElement('button', { onClick: reset }, 'Retry profile'),
}));

class TestErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    override state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    override render() {
        return this.state.failed ? 'Route not found' : this.props.children;
    }
}

function profile(source = Source.Farcaster, profileId = '966'): Profile {
    return {
        source,
        profileSource: source,
        profileId,
        handle: 'suji',
        fullHandle: 'suji',
        displayName: `${source} profile`,
        pfp: '',
        followerCount: 1,
        followingCount: 1,
        status: ProfileStatus.Active,
        verified: false,
    } as Profile;
}

function pageData(source = Source.Farcaster, id = 'suji'): ProfilePageData {
    return {
        relatedProfile: {
            walletProfiles: [],
            solanaWalletProfiles: [],
            lensProfilesV3: [],
            farcasterProfiles: [],
            twitterProfiles: [],
            bskyProfiles: [],
        },
        profiles: [],
        identity: { source, id },
        identityFromUrl: { source, id },
        socialProfile: null,
        walletProfile: null,
        accountSuspended: false,
        accountNotFound: false,
    };
}

function Feed() {
    return createElement('div', null, `Feed ${useContext(ProfileContext).refreshedSocialProfile?.profileId}`);
}

const clients: QueryClient[] = [];
function mount(data = pageData(), requestedLoginSource?: Source.Twitter) {
    const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0, gcTime: Infinity } } });
    clients.push(client);
    const view = (next: ProfilePageData) =>
        createElement(
            QueryClientProvider,
            { client },
            createElement(
                TestErrorBoundary,
                null,
                createElement(ProfilePageLayout, {
                    pageData: next,
                    source: next.identityFromUrl.source as Source.Farcaster,
                    urlId: next.identityFromUrl.id,
                    requestedLoginSource,
                    children: createElement(Feed),
                }),
            ),
        );
    const result = render(view(data));
    return { ...result, navigate: (next: ProfilePageData) => result.rerender(view(next)) };
}

beforeEach(() => {
    vi.resetAllMocks();
    isSyncing.mockReturnValue(false);
    currentProfile.mockReturnValue(null);
});
afterEach(() => {
    cleanup();
    clients.splice(0).forEach((client) => client.clear());
});

describe('ProfilePageLayout recovery', () => {
    it('keeps the header and loads both profile details and the feed after an SSR miss', async () => {
        const pending = Promise.withResolvers<Profile>();
        getProfileByHandle.mockReturnValue(pending.promise);
        mount();
        expect(screen.getByText(/Account header/)).toBeTruthy();
        expect(screen.getByText(/Loading profile/)).toBeTruthy();
        expect(screen.queryByText(/Suspended/)).toBeNull();
        await act(async () => pending.resolve(profile()));
        expect(await screen.findByText('Feed 966')).toBeTruthy();
        expect(screen.getByText(/Farcaster profile/)).toBeTruthy();
        expect(getProfileById).not.toHaveBeenCalled();
    });

    it('retries transient failures and allows manual recovery without showing suspension', async () => {
        getProfileByHandle.mockRejectedValue(new Error('upstream request suspended after timeout'));
        mount();
        const retry = await screen.findByRole('button', { name: 'Retry profile' });
        expect(getProfileByHandle).toHaveBeenCalledTimes(3);
        expect(screen.queryByText(/^Suspended$/)).toBeNull();
        getProfileByHandle.mockResolvedValue(profile());
        fireEvent.click(retry);
        expect(await screen.findByText('Feed 966')).toBeTruthy();
    });

    it('isolates platform queries and ignores a late response from the previous platform', async () => {
        const pending = Promise.withResolvers<Profile>();
        getProfileByHandle.mockImplementation((source: Source) =>
            source === Source.Farcaster ? pending.promise : Promise.resolve(profile(Source.Lens, 'lens-id')),
        );
        const view = mount();
        view.navigate(pageData(Source.Lens, 'suji.lens'));
        expect(await screen.findByText('Feed lens-id')).toBeTruthy();
        await act(async () => pending.resolve(profile()));
        expect(screen.getByText('Feed lens-id')).toBeTruthy();
        expect(screen.queryByText('Feed 966')).toBeNull();
        expect(getProfileByHandle).toHaveBeenCalledWith(Source.Lens, 'suji.lens');
    });

    it('does not reuse a suspended Farcaster result for Lens', async () => {
        getProfileByHandle.mockRejectedValueOnce(new AccountSuspendedError('suji', Source.Farcaster));
        const view = mount();
        expect(await screen.findByText(/Suspended/)).toBeTruthy();
        getProfileByHandle.mockResolvedValue(profile(Source.Lens, 'lens-id'));
        view.navigate(pageData(Source.Lens, 'suji.lens'));
        expect(await screen.findByText('Feed lens-id')).toBeTruthy();
        expect(screen.queryByText(/Suspended/)).toBeNull();
    });

    it('renders an available inactive profile without treating its activity status as suspension', () => {
        const loaded = { ...profile(), status: ProfileStatus.Inactive };
        getProfileById.mockResolvedValue(loaded);
        mount({ ...pageData(), socialProfile: loaded });
        expect(screen.getByText('Feed 966')).toBeTruthy();
        expect(screen.queryByText(/Suspended/)).toBeNull();
        expect(getProfileByHandle).not.toHaveBeenCalled();
    });

    it('renders explicit server suspension without requesting public profile data', () => {
        mount({ ...pageData(), accountSuspended: true });
        expect(screen.getByText(/Suspended/)).toBeTruthy();
        expect(getProfileByHandle).not.toHaveBeenCalled();
    });

    it('maps a missing account to the not-found route without retrying', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            getProfileByHandle.mockRejectedValue(new NotFoundError('Profile not found'));
            mount();
            expect(await screen.findByText('Route not found')).toBeTruthy();
            expect(getProfileByHandle).toHaveBeenCalledTimes(1);
        } finally {
            consoleError.mockRestore();
        }
    });

    it('waits for session sync and still requires login for private sources', async () => {
        isSyncing.mockReturnValue(true);
        const view = mount(pageData(Source.Twitter), Source.Twitter);
        expect(screen.getByText(/Loading profile/)).toBeTruthy();
        expect(getProfileByHandle).not.toHaveBeenCalled();
        isSyncing.mockReturnValue(false);
        view.navigate(pageData(Source.Twitter));
        expect(screen.getByText(/Sign in required/)).toBeTruthy();
        expect(getProfileByHandle).not.toHaveBeenCalled();
        currentProfile.mockReturnValue({ profileId: 'viewer' });
        getProfileByHandle.mockResolvedValue(profile(Source.Twitter));
        view.navigate(pageData(Source.Twitter));
        await waitFor(() => expect(screen.getByText('Feed 966')).toBeTruthy());
    });
});
