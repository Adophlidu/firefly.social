// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ToggleFollowChannelButton } from '#/components/Channel/ToggleFollowChannelButton.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

const mocks = vi.hoisted(() => ({
    captureFollowChannelEvent: vi.fn(),
    captureUnfollowChannelEvent: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    joinChannel: vi.fn(),
    leaveChannel: vi.fn(),
}));

vi.mock('@dimensiondev/ui/ToggleJoinButton', () => ({
    ToggleJoinButton: ({ joined, onClick }: { joined: boolean; onClick?: () => void }) =>
        createElement('button', { onClick, type: 'button' }, joined ? 'Following' : 'Follow'),
}));
vi.mock('@tanstack/react-query', () => ({
    useQuery: () => ({ data: undefined, isLoading: false }),
}));
vi.mock('#/controllers/openLoginModal.js', () => ({
    openLoginModalWithGuard: vi.fn(),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueErrorMessage: mocks.enqueueErrorMessage,
    enqueueSuccessMessage: mocks.enqueueSuccessMessage,
}));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: () => ({
        joinChannel: mocks.joinChannel,
        leaveChannel: mocks.leaveChannel,
    }),
}));
vi.mock('#/helpers/resolveSourceName.js', () => ({
    resolveSourceName: () => 'Farcaster',
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({
    useCurrentProfile: () => ({ profileId: '123' }),
}));
vi.mock('#/providers/lens/requestLensChannelMembership.js', () => ({
    joinOrRequestLensChannel: vi.fn(),
    leaveLensChannelMembership: vi.fn(),
}));
vi.mock('#/providers/lens/resolveChannelMembershipStatus.js', () => ({
    resolveChannelMembershipStatus: vi.fn(),
}));
vi.mock('#/providers/telemetry/captureChannelEvent.js', () => ({
    captureFollowChannelEvent: mocks.captureFollowChannelEvent,
    captureUnfollowChannelEvent: mocks.captureUnfollowChannelEvent,
}));

function createFarcasterChannel(isMember: boolean): Channel {
    return {
        source: Source.Farcaster,
        id: 'firefly',
        name: 'Firefly',
        imageUrl: '',
        url: 'https://farcaster.xyz/~/channel/firefly',
        parentUrl: '',
        followerCount: 1,
        timestamp: 0,
        isMember,
    };
}

function getSuccessMessage(): string {
    const message = mocks.enqueueSuccessMessage.mock.calls[0]?.[0] as ReactNode;
    return renderToStaticMarkup(message);
}

describe('ToggleFollowChannelButton', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.joinChannel.mockResolvedValue(true);
        mocks.leaveChannel.mockResolvedValue(true);
    });

    afterEach(cleanup);

    test('joins an unfollowed Farcaster channel', async () => {
        const channel = createFarcasterChannel(false);
        render(createElement(ToggleFollowChannelButton, { channel }));

        fireEvent.click(screen.getByRole('button', { name: 'Follow' }));

        await waitFor(() => expect(mocks.enqueueSuccessMessage).toHaveBeenCalledOnce());
        expect(mocks.joinChannel).toHaveBeenCalledWith(channel);
        expect(mocks.leaveChannel).not.toHaveBeenCalled();
        expect(getSuccessMessage()).toContain('Followed /firefly on Farcaster');
        expect(mocks.captureFollowChannelEvent).toHaveBeenCalledWith(channel);
        expect(mocks.captureUnfollowChannelEvent).not.toHaveBeenCalled();
        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
    });

    test('leaves a followed Farcaster channel', async () => {
        const channel = createFarcasterChannel(true);
        render(createElement(ToggleFollowChannelButton, { channel }));

        fireEvent.click(screen.getByRole('button', { name: 'Following' }));

        await waitFor(() => expect(mocks.enqueueSuccessMessage).toHaveBeenCalledOnce());
        expect(mocks.leaveChannel).toHaveBeenCalledWith(channel);
        expect(mocks.joinChannel).not.toHaveBeenCalled();
        expect(getSuccessMessage()).toContain('Unfollowed /firefly on Farcaster');
        expect(mocks.captureUnfollowChannelEvent).toHaveBeenCalledWith(channel);
        expect(mocks.captureFollowChannelEvent).not.toHaveBeenCalled();
        expect(mocks.enqueueErrorMessage).not.toHaveBeenCalled();
    });
});
