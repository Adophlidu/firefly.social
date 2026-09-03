/// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createElement, Fragment, type ReactNode, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ConversationMoreMenu } from '#/components/DirectMessages/ConversationMoreMenu.js';
import type { DirectMessageConversation } from '#/components/DirectMessages/types.js';
import { render } from '#tests/helpers/render.js';

const {
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    getProfileRelation,
    isHostAvailable,
    requestTip,
    toggleProfileFollow,
    toggleProfileMute,
} = vi.hoisted(() => ({
    enqueueInfoMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    getProfileRelation: vi.fn(),
    isHostAvailable: vi.fn(),
    requestTip: vi.fn(),
    toggleProfileFollow: vi.fn(),
    toggleProfileMute: vi.fn(),
}));

vi.mock('#/bridge/host.js', async () => ({
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    getProfileRelation,
    // The real guard, so the test is pinned to the shape the bridge package actually defines.
    isDmTipIneligible: (await import('@dimensiondev/iframe-bridge')).isDmTipIneligible,
    isHostAvailable,
    requestTip,
    toggleProfileFollow,
    toggleProfileMute,
}));

// The menu chrome only gets in the way here; render the panel inline with a no-op `close`, and
// report the menu as open so the lazy relation lookup runs exactly as it does in the real menu.
// The extra button re-announces an open, standing in for the user closing and reopening the menu.
vi.mock('@dimensiondev/ui/MoreActionMenu', () => ({
    MoreActionMenu: ({
        children,
        onMenuOpenChange,
    }: {
        children: (ctx: { close: () => void }) => ReactNode;
        onMenuOpenChange?: (open: boolean) => void;
    }) => {
        useEffect(() => {
            onMenuOpenChange?.(true);
        }, [onMenuOpenChange]);
        return createElement(
            Fragment,
            null,
            createElement('button', {
                type: 'button',
                'data-testid': 'reopen-menu',
                onClick: () => onMenuOpenChange?.(true),
            }),
            children({ close: () => undefined }),
        );
    },
}));
vi.mock('@dimensiondev/ui/MenuGroup', () => ({ MenuGroup: ({ children }: { children: ReactNode }) => children }));
vi.mock('@dimensiondev/ui/MenuButton', () => ({
    MenuButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) =>
        createElement('button', { type: 'button', onClick }, children),
}));
vi.mock('@dimensiondev/ui/Tooltip', () => ({ Tooltip: ({ children }: { children: ReactNode }) => children }));
vi.mock('@headlessui/react', () => ({ MenuItem: ({ children }: { children: ReactNode }) => children }));
vi.mock('@dimensiondev/assets/dollar.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/eye.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/eye-slash.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/follow-user.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/more.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/mute.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/pinned.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/trash.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/unfollow-user.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/unmute.svg', () => ({ default: () => null }));

const conversation: DirectMessageConversation = {
    id: 'channel-1',
    targetUserId: '0xpeer',
    name: 'Peer',
    handle: 'peer.lens',
    initials: 'P',
    preview: '',
    timestamp: '',
    unreadCount: 0,
    lastReadMessageId: null,
};

function renderMenu(onTipSuccess = vi.fn()) {
    render(
        createElement(ConversationMoreMenu, {
            account: '0xme',
            conversation,
            tipIdentity: { source: 'Lens', id: '0xpeer' },
            onTipSuccess,
        }),
    );
    return onTipSuccess;
}

/** Renders and lets the lazy relation lookup settle, so the labels reflect the host's answer. */
async function renderSettledMenu(onTipSuccess = vi.fn()) {
    await act(async () => {
        renderMenu(onTipSuccess);
    });
    return onTipSuccess;
}

beforeEach(() => {
    // The default: framed, with no relation to report, so the menu keeps its optimistic labels.
    isHostAvailable.mockReturnValue(true);
    getProfileRelation.mockResolvedValue(null);
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ConversationMoreMenu tips', () => {
    test('reports a failed tip instead of failing silently', async () => {
        requestTip.mockRejectedValue(new Error('wallet rejected'));
        const onTipSuccess = renderMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Send a tip'));
        });

        expect(enqueueMessageFromError).toHaveBeenCalledTimes(1);
        expect(onTipSuccess).not.toHaveBeenCalled();
    });

    test('stays quiet when the host declines — a dismissed modal is not an error', async () => {
        requestTip.mockResolvedValue(null);
        const onTipSuccess = renderMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Send a tip'));
        });

        expect(enqueueMessageFromError).not.toHaveBeenCalled();
        expect(enqueueInfoMessage).not.toHaveBeenCalled();
        expect(onTipSuccess).not.toHaveBeenCalled();
    });

    test('explains a peer the host refuses to tip instead of doing nothing', async () => {
        // This app can only screen the active account; a peer linked to one of the user's other
        // profiles gets past its own guard and is refused by the host.
        requestTip.mockResolvedValue({ ineligible: true, reason: 'self-tip' });
        const onTipSuccess = renderMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Send a tip'));
        });

        expect(enqueueInfoMessage).toHaveBeenCalledTimes(1);
        expect(enqueueMessageFromError).not.toHaveBeenCalled();
        expect(onTipSuccess).not.toHaveBeenCalled();
    });

    test('leaves the missing-wallet message to the host, which names the peer', async () => {
        requestTip.mockResolvedValue({ ineligible: true, reason: 'no-wallet' });
        const onTipSuccess = renderMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Send a tip'));
        });

        expect(enqueueInfoMessage).not.toHaveBeenCalled();
        expect(onTipSuccess).not.toHaveBeenCalled();
    });

    test('posts the tip message when the host returns a result', async () => {
        const result = { amount: '5', hash: '0xhash', token: { id: 'usdc', symbol: 'USDC', chainId: 8453 } };
        requestTip.mockResolvedValue(result);
        const onTipSuccess = renderMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Send a tip'));
        });

        expect(onTipSuccess).toHaveBeenCalledWith(result);
        expect(enqueueMessageFromError).not.toHaveBeenCalled();
    });

    test('hides the tip action on the signed-in account own conversation', () => {
        render(
            createElement(ConversationMoreMenu, {
                account: '0xme',
                conversation: { ...conversation, targetUserId: '0xme' },
                tipIdentity: { source: 'Lens', id: '0xME' },
                onTipSuccess: vi.fn(),
            }),
        );

        expect(screen.queryByText('Send a tip')).toBeNull();
    });
});

describe('ConversationMoreMenu follow', () => {
    test('labels the item from the host relation, not from the conversation', async () => {
        getProfileRelation.mockResolvedValue({ following: true, muted: false });
        await renderSettledMenu();

        expect(getProfileRelation).toHaveBeenCalledWith({ source: 'Lens', id: '0xpeer' }, 'peer.lens');
        expect(screen.getByText('Unfollow @peer.lens')).toBeTruthy();
        expect(screen.queryByText('Follow @peer.lens')).toBeNull();
    });

    test('keeps the optimistic label while the host has not answered', async () => {
        await renderSettledMenu();

        expect(screen.getByText('Follow @peer.lens')).toBeTruthy();
    });

    test('asks again on the next open when the host could not answer', async () => {
        // A null relation means signed out or a transient failure. Latching it would leave the
        // labels stale for the life of the mount — including right after the user logs in through
        // the follow action's own login modal — and the next toggle would send the wrong state.
        await renderSettledMenu();
        expect(getProfileRelation).toHaveBeenCalledTimes(1);

        getProfileRelation.mockResolvedValue({ following: true, muted: false });
        await act(async () => {
            fireEvent.click(screen.getByTestId('reopen-menu'));
        });

        expect(getProfileRelation).toHaveBeenCalledTimes(2);
        expect(screen.getByText('Unfollow @peer.lens')).toBeTruthy();
    });

    test('does not re-ask once the host has answered', async () => {
        getProfileRelation.mockResolvedValue({ following: true, muted: false });
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByTestId('reopen-menu'));
        });

        expect(getProfileRelation).toHaveBeenCalledTimes(1);
    });

    test('tells the user instead of doing nothing when there is no host', async () => {
        // Standalone (dev) builds have nothing to follow through; a silent no-op would be a dead
        // button, which is exactly what the pending menu items avoid.
        isHostAvailable.mockReturnValue(false);
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Follow @peer.lens'));
        });

        expect(enqueueInfoMessage).toHaveBeenCalledTimes(1);
        expect(toggleProfileFollow).not.toHaveBeenCalled();
    });

    test('ignores a second click landing before the first re-render', async () => {
        let resolveToggle: ((value: { following: boolean }) => void) | undefined;
        toggleProfileFollow.mockImplementation(
            () =>
                new Promise((resolve) => {
                    resolveToggle = resolve;
                }),
        );
        await renderSettledMenu();

        await act(async () => {
            const item = screen.getByText('Follow @peer.lens');
            fireEvent.click(item);
            fireEvent.click(item);
        });

        expect(toggleProfileFollow).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolveToggle?.({ following: true });
        });
    });

    test('follows through the host and relabels itself from the answer', async () => {
        toggleProfileFollow.mockResolvedValue({ following: true });
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Follow @peer.lens'));
        });

        expect(toggleProfileFollow).toHaveBeenCalledWith({ source: 'Lens', id: '0xpeer' }, 'peer.lens', false);
        expect(enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Unfollow @peer.lens')).toBeTruthy();
    });

    test('stays quiet when the host answers null — a login prompt is not a failure', async () => {
        toggleProfileFollow.mockResolvedValue(null);
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Follow @peer.lens'));
        });

        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(enqueueMessageFromError).not.toHaveBeenCalled();
        expect(screen.getByText('Follow @peer.lens')).toBeTruthy();
    });

    test('reports a failed follow instead of failing silently', async () => {
        toggleProfileFollow.mockRejectedValue(new Error('lens said no'));
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Follow @peer.lens'));
        });

        expect(enqueueMessageFromError).toHaveBeenCalledTimes(1);
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        // The label must not advance past an action that never happened.
        expect(screen.getByText('Follow @peer.lens')).toBeTruthy();
    });
});

describe('ConversationMoreMenu mute', () => {
    test('labels the item from the profile relation, not the conversation mute flag', async () => {
        // `conversation.isMuted` is Orb's per-conversation flag; this action targets the Lens
        // profile, so the two must not be confused.
        getProfileRelation.mockResolvedValue({ following: false, muted: true });
        await act(async () => {
            render(
                createElement(ConversationMoreMenu, {
                    account: '0xme',
                    conversation: { ...conversation, isMuted: false },
                    tipIdentity: { source: 'Lens', id: '0xpeer' },
                    onTipSuccess: vi.fn(),
                }),
            );
        });

        expect(screen.getByText('Unmute @peer.lens')).toBeTruthy();
    });

    test('mutes through the host and relabels itself from the answer', async () => {
        toggleProfileMute.mockResolvedValue({ muted: true });
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Mute @peer.lens'));
        });

        expect(toggleProfileMute).toHaveBeenCalledWith({ source: 'Lens', id: '0xpeer' }, 'peer.lens', false);
        expect(enqueueSuccessMessage).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Unmute @peer.lens')).toBeTruthy();
    });

    test('stays quiet when the host answers null — a dismissed confirmation is not a failure', async () => {
        toggleProfileMute.mockResolvedValue(null);
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Mute @peer.lens'));
        });

        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
        expect(enqueueMessageFromError).not.toHaveBeenCalled();
        expect(screen.getByText('Mute @peer.lens')).toBeTruthy();
    });

    test('reports a failed mute instead of failing silently', async () => {
        toggleProfileMute.mockRejectedValue(new Error('lens said no'));
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Mute @peer.lens'));
        });

        expect(enqueueMessageFromError).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Mute @peer.lens')).toBeTruthy();
    });

    test('tells the user instead of doing nothing when there is no host', async () => {
        isHostAvailable.mockReturnValue(false);
        await renderSettledMenu();

        await act(async () => {
            fireEvent.click(screen.getByText('Mute @peer.lens'));
        });

        expect(enqueueInfoMessage).toHaveBeenCalledTimes(1);
        expect(toggleProfileMute).not.toHaveBeenCalled();
    });
});

describe('ConversationMoreMenu self conversation', () => {
    test('hides follow and mute, and never asks the host about itself', async () => {
        await act(async () => {
            render(
                createElement(ConversationMoreMenu, {
                    account: '0xme',
                    conversation: { ...conversation, targetUserId: '0xme' },
                    tipIdentity: { source: 'Lens', id: '0xME' },
                    onTipSuccess: vi.fn(),
                }),
            );
        });

        expect(screen.queryByText('Follow @peer.lens')).toBeNull();
        expect(screen.queryByText('Mute @peer.lens')).toBeNull();
        expect(getProfileRelation).not.toHaveBeenCalled();
    });
});
