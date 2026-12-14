/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useOwnerProfile } from '#/hooks/cards/useOwnerProfile.js';

const mocks = vi.hoisted(() => ({ getWalletProfileInfoList: vi.fn() }));

vi.mock('#/providers/firefly/prediction/getWalletProfileInfoList.js', () => ({
    getWalletProfileInfoList: mocks.getWalletProfileInfoList,
}));
vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({
    getStampAvatarByProfileId: (_: string, id: string) => `stamp:${id}`,
}));
vi.mock('#/helpers/getProfileUrl.js', () => ({
    getProfileUrl: ({ profileId }: { profileId: string }) => `/profile/wallet/${profileId}`,
}));

const ADDRESS = '0x14B662fC59f87Ec004c2C25E0A2a49c9f858ef8c';

function walletResponse(profile: Record<string, unknown>) {
    return { data: { walletAddress: [{ [ADDRESS]: profile }] } };
}

const bareWallet = {
    walletProfiles: [{ address: ADDRESS, ens: [], primary_ens: null, avatar: 'wallet-avatar' }],
    farcasterProfiles: [],
    twitterProfiles: [],
    lensProfilesV3: [],
    bskyProfiles: [],
};

function render(address: string | null, renaissOwner?: { username: string | null; avatarUrl: string | null }) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useOwnerProfile(address, renaissOwner), { wrapper });
}

beforeEach(() => {
    mocks.getWalletProfileInfoList.mockReset();
});

describe('useOwnerProfile', () => {
    test('prefers the Firefly profile bound to the wallet and links to the wallet profile', async () => {
        mocks.getWalletProfileInfoList.mockResolvedValue(
            walletResponse({
                ...bareWallet,
                account: { displayName: 'Trees', avatar: 'firefly-avatar', accountID: '42' },
            }),
        );

        const { result } = render(ADDRESS, { username: 'TreesHear4440', avatarUrl: 'renaiss-avatar' });

        await waitFor(() => expect(result.current.profile?.displayName).toBe('Trees'));
        expect(result.current.profile).toEqual({
            displayName: 'Trees',
            avatarUrl: 'firefly-avatar',
            href: `/profile/wallet/${ADDRESS}`,
        });
    });

    test('falls back to the Renaiss username when the wallet has no named profile', async () => {
        mocks.getWalletProfileInfoList.mockResolvedValue(walletResponse(bareWallet));

        const { result } = render(ADDRESS, { username: 'TreesHear4440', avatarUrl: 'renaiss-avatar' });

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.profile).toEqual({
            displayName: 'TreesHear4440',
            avatarUrl: 'renaiss-avatar',
            href: null,
        });
    });

    test('falls back to the shortened address and the stamp avatar', async () => {
        mocks.getWalletProfileInfoList.mockRejectedValue(new Error('network'));

        const { result } = render(ADDRESS, { username: null, avatarUrl: null });

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.profile).toEqual({
            displayName: '0x14B6...ef8c',
            avatarUrl: `stamp:${ADDRESS}`,
            href: null,
        });
    });

    test('does not query without an address', () => {
        const { result } = render(null);

        expect(result.current.profile).toBeNull();
        expect(mocks.getWalletProfileInfoList).not.toHaveBeenCalled();
    });
});
