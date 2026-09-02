/// @vitest-environment jsdom
/// @vitest-environment-options { "url": "https://firefly.social/dm-iframe/?panel=1&to=0xpeer&channel=chan-1" }

import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { DirectMessages } from '#/components/DirectMessages/DirectMessages.js';
import { render } from '#tests/helpers/render.js';

interface ThreadProps {
    isVisible: boolean;
    isActive: boolean;
}

const { channel, identity, threadProps } = vi.hoisted(() => ({
    threadProps: { current: undefined as ThreadProps | undefined },
    identity: { current: { account: '0xme', profileId: 'lens/me', token: 't', profile: null } },
    channel: {
        id: 'chan-1',
        name: 'peer',
        last_message_at: null,
        last_message: null,
        other_member_profile: { address: '0xpeer', handle: 'peer', name: 'Peer', picture: null, rawPicture: null },
        channel_membership: {
            unread_count: 3,
            last_read_message_id: null,
            is_muted: false,
            is_pinned: false,
            is_hidden: false,
            chat_request_type: null,
        },
    },
}));

vi.mock('#/bridge/host.js', () => ({ enqueueMessageFromError: vi.fn(), requestLogin: vi.fn() }));
vi.mock('@dimensiondev/assets/conversation-box.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/messages.svg', () => ({ default: () => null }));
vi.mock('#/components/DirectMessages/ConversationList.js', () => ({
    ConversationList: () => createElement('div', { 'data-testid': 'conversation-list' }),
}));
vi.mock('#/components/DirectMessages/ConversationListToggle.js', () => ({ ConversationListToggle: () => null }));
vi.mock('#/components/DirectMessages/MessageThread.js', () => ({
    MessageThread: (props: ThreadProps) => {
        threadProps.current = props;
        return createElement('div', { 'data-testid': 'message-thread' });
    },
}));
vi.mock('#/components/DirectMessages/NewMessageModal.js', () => ({
    NewMessageModal: () => createElement('div', { 'data-testid': 'new-message-modal' }),
}));
vi.mock('#/hooks/useDmRealtime.js', () => ({ useDmRealtime: () => undefined }));
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsMedium: () => false }));
vi.mock('#/hooks/useDirectMessages.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/hooks/useDirectMessages.js')>()),
    useAuthenticatedDmAccount: () => ({
        identity: identity.current,
        account: identity.current.account,
        authenticatedAccount: identity.current.account,
    }),
    useDmChannels: () => ({
        data: { pages: [[channel]] },
        error: null,
        isPending: false,
        isSuccess: true,
        refetch: vi.fn(),
    }),
    useDmLastMessages: () => new Map(),
    useStartDmChat: () => ({ mutateAsync: vi.fn() }),
}));

function openAt(search: string) {
    window.history.replaceState({}, '', `/dm-iframe/${search}`);
    return render(createElement(DirectMessages));
}

function postVisibility(visible: boolean) {
    act(() => {
        window.dispatchEvent(
            new MessageEvent('message', {
                data: { source: 'firefly-host', type: 'dm-panel-visibility', visible },
                origin: window.location.origin,
            }),
        );
    });
}

beforeEach(() => {
    threadProps.current = undefined;
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('DirectMessages in the host floating window', () => {
    test('shows the thread alone, with nothing that could switch the peer', () => {
        openAt('?panel=1&to=0xpeer&channel=chan-1');

        expect(screen.getByTestId('message-thread')).toBeTruthy();
        // The host's chrome names one peer; a list or a new-message modal could quietly move the
        // conversation out from under it.
        expect(screen.queryByTestId('conversation-list')).toBeNull();
        expect(screen.queryByTestId('new-message-modal')).toBeNull();
    });

    test('ignores Escape, which elsewhere reveals the conversation list', () => {
        openAt('?panel=1&to=0xpeer&channel=chan-1');

        fireEvent.keyDown(window, { key: 'Escape' });

        expect(screen.getByTestId('message-thread')).toBeTruthy();
        expect(screen.queryByTestId('conversation-list')).toBeNull();
    });

    test('stops treating the conversation as read while the window is minimized', () => {
        openAt('?panel=1&to=0xpeer&channel=chan-1');
        expect(threadProps.current).toMatchObject({ isVisible: true, isActive: true });

        postVisibility(false);
        expect(threadProps.current).toMatchObject({ isVisible: false, isActive: false });

        postVisibility(true);
        expect(threadProps.current).toMatchObject({ isVisible: true, isActive: true });
    });
});

describe('DirectMessages on the full page', () => {
    test('keeps the list, the new-message modal and the Escape shortcut', () => {
        openAt('?channel=chan-1');

        expect(screen.getByTestId('conversation-list')).toBeTruthy();
        expect(screen.getByTestId('new-message-modal')).toBeTruthy();

        // Mobile layout (useIsMedium is false here): Escape leaves the thread for the list, which
        // shows up as the thread no longer counting as on screen.
        expect(threadProps.current).toMatchObject({ isVisible: true, isActive: true });
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(threadProps.current).toMatchObject({ isVisible: false, isActive: false });
    });

    test('is never told to hide by a stray host message', () => {
        openAt('?channel=chan-1');

        postVisibility(false);

        expect(threadProps.current).toMatchObject({ isVisible: true, isActive: true });
    });
});
