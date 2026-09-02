/// @vitest-environment jsdom

import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { ConversationMoreMenu } from '#/components/DirectMessages/ConversationMoreMenu.js';
import type { DirectMessageConversation } from '#/components/DirectMessages/types.js';
import { render } from '#tests/helpers/render.js';

const { enqueueInfoMessage, enqueueMessageFromError, requestTip } = vi.hoisted(() => ({
    enqueueInfoMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
    requestTip: vi.fn(),
}));

vi.mock('#/bridge/host.js', async () => ({
    enqueueInfoMessage,
    enqueueMessageFromError,
    // The real guard, so the test is pinned to the shape the bridge package actually defines.
    isDmTipIneligible: (await import('@dimensiondev/iframe-bridge')).isDmTipIneligible,
    requestTip,
}));

// The menu chrome only gets in the way here; render the panel inline with a no-op `close`.
vi.mock('@dimensiondev/ui/MoreActionMenu', () => ({
    MoreActionMenu: ({ children }: { children: (ctx: { close: () => void }) => ReactNode }) =>
        children({ close: () => undefined }),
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
