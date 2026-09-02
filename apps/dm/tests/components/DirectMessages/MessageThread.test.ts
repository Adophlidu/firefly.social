/// @vitest-environment jsdom

import type { ChatMessage } from '@dimensiondev/orb-chat';
import { act, cleanup } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { MessageThread } from '#/components/DirectMessages/MessageThread.js';
import type { DirectMessageConversation } from '#/components/DirectMessages/types.js';
import { render } from '#tests/helpers/render.js';

const { markRead, messagePages } = vi.hoisted(() => ({
    markRead: vi.fn(),
    messagePages: { current: [] as ChatMessage[][] },
}));

vi.mock('@dimensiondev/assets/arrow-down.svg', () => ({ default: () => null }));
vi.mock('#/bridge/host.js', () => ({
    navigate: vi.fn(),
    resolveProfilePath: () => '',
    enqueueMessageFromError: vi.fn(),
}));
vi.mock('#/components/DirectMessages/MessageComposer.js', () => ({ MessageComposer: () => null }));
vi.mock('#/components/DirectMessages/ConversationMoreMenu.js', () => ({ ConversationMoreMenu: () => null }));
vi.mock('#/components/DirectMessages/ConversationListToggle.js', () => ({ ConversationListToggle: () => null }));
vi.mock('#/components/DirectMessages/messageRenderers.js', () => ({
    MESSAGE_RENDERERS: new Proxy({}, { get: () => () => null }),
}));
vi.mock('@dimensiondev/ui/ContactAvatar', () => ({ ContactAvatar: () => null }));
vi.mock('@dimensiondev/ui/BackButton', () => ({ BackButton: () => null }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({ Tooltip: ({ children }: { children: unknown }) => children }));

vi.mock('#/hooks/useDirectMessages.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/hooks/useDirectMessages.js')>()),
    useDmMessages: () => ({
        data: { pages: messagePages.current },
        error: null,
        isPending: false,
        hasNextPage: false,
        isFetchingNextPage: false,
        fetchNextPage: vi.fn(),
        refetch: vi.fn(),
    }),
    useDmLatestMessages: () => ({ data: undefined }),
    useMarkDmRead: () => markRead,
    useSendDmMessage: () => ({ mutate: vi.fn() }),
    useSendDmTip: () => ({ mutate: vi.fn(), mutateAsync: vi.fn() }),
}));

function createMessage(id: string): ChatMessage {
    return {
        id,
        channel_id: 'channel-1',
        author_id: '0xpeer',
        content: id,
        parent_message_id: null,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        sticker_id: null,
        shared_publication_id: null,
        offer_id: null,
        sale_id: null,
        interactive_action_id: null,
        author_profile: { id: '0xpeer', address: '0xpeer', ownedBy: '0xpeer', name: null, handle: null, picture: null },
        attachments: [],
    } as unknown as ChatMessage;
}

const conversation: DirectMessageConversation = {
    id: 'channel-1',
    targetUserId: '0xpeer',
    name: 'Peer',
    handle: 'peer.lens',
    initials: 'P',
    preview: '',
    timestamp: '',
    unreadCount: 1,
    lastReadMessageId: null,
};

function threadElement(isActive = true) {
    return createElement(MessageThread, {
        account: '0xme',
        conversation,
        currentProfile: null,
        isVisible: true,
        isActive,
    });
}

function renderThread() {
    return render(threadElement());
}

beforeEach(() => {
    messagePages.current = [[createMessage('m1')]];
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('MessageThread read receipts', () => {
    test('marks the latest server message read once, not on every render', async () => {
        markRead.mockResolvedValue(undefined);

        const view = renderThread();
        await act(async () => undefined);
        expect(markRead).toHaveBeenCalledTimes(1);
        expect(markRead).toHaveBeenCalledWith('m1');

        // Leaving and re-entering the conversation re-runs the effect. A successful receipt must
        // not be re-sent for the same message.
        await act(async () => {
            view.rerender(threadElement(false));
        });
        await act(async () => {
            view.rerender(threadElement(true));
        });

        expect(markRead).toHaveBeenCalledTimes(1);
    });

    test('retries the same message after a failed request instead of staying unread forever', async () => {
        markRead.mockRejectedValueOnce(new Error('network down')).mockResolvedValue(undefined);

        const view = renderThread();
        await act(async () => undefined);
        expect(markRead).toHaveBeenCalledTimes(1);

        // The identical re-entry as above, except the first attempt failed. The conversation would
        // stay unread forever if the failed attempt had left its id recorded as already read.
        await act(async () => {
            view.rerender(threadElement(false));
        });
        await act(async () => {
            view.rerender(threadElement(true));
        });

        expect(markRead).toHaveBeenCalledTimes(2);
        expect(markRead).toHaveBeenLastCalledWith('m1');
    });
});
