/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper, createTestQueryClient } from '@tests/fixtures/queryClient.js';

import { ChatArchivedSessions } from '#/components/ChatArchivedSessions.js';
import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    type ChatSessionsInfiniteData,
    flattenChatSessionsPages,
} from '#/hooks/useChatSessions.js';
import type { ChatSessionRow } from '#/libs/ChatSessionsApi.js';

const { listChatSessions, deleteChatSession, updateChatSession } = vi.hoisted(() => ({
    listChatSessions: vi.fn(),
    deleteChatSession: vi.fn(),
    updateChatSession: vi.fn(),
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray, ...values: unknown[]) => String.raw(strings, ...values) }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => 'loading' }));
vi.mock('@dimensiondev/ui/ChatHistorySessionRow', () => ({
    ChatHistorySessionRow: ({
        session,
        onSelect,
        onDelete,
    }: {
        session: ChatSessionRow;
        onSelect: (id: string) => void;
        onDelete: (id: string) => void;
    }) =>
        createElement(
            'li',
            null,
            createElement('button', { type: 'button', onClick: () => onSelect(session.sessionId) }, session.title),
            createElement('button', { type: 'button', onClick: () => onDelete(session.sessionId) }, 'Delete'),
        ),
}));
vi.mock('#/libs/ChatSessionsApi.js', () => ({ listChatSessions, deleteChatSession, updateChatSession }));
vi.mock('#/controllers/openConfirmModal.js', () => ({
    openAndWaitForCloseConfirmModal: vi.fn(async () => true),
}));

function row(sessionId: string, title: string): ChatSessionRow {
    return {
        sessionId,
        title,
        isPinned: false,
        pinnedAt: null,
        isArchived: true,
        archivedAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
    } as ChatSessionRow;
}

function renderSessions() {
    const client = createTestQueryClient();
    const onSelect = vi.fn();
    const onDelete = vi.fn();
    render(createElement(ChatArchivedSessions, { enabled: true, activeSessionId: null, onSelect, onDelete }), {
        wrapper: createQueryClientWrapper(client),
    });
    return { client, onSelect, onDelete };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ChatArchivedSessions', () => {
    test('lists archived threads and opens one', async () => {
        listChatSessions.mockResolvedValue({ sessions: [row('a', 'Old thread')] });
        const { onSelect } = renderSessions();

        fireEvent.click(await screen.findByRole('button', { name: 'Old thread' }));
        expect(listChatSessions).toHaveBeenCalledWith({ archived: true, cursor: undefined });
        expect(onSelect).toHaveBeenCalledWith('a');
    });

    test('deletes a thread optimistically', async () => {
        listChatSessions.mockResolvedValue({ sessions: [row('a', 'Old thread'), row('b', 'Other')] });
        deleteChatSession.mockResolvedValue({});
        const { client, onDelete } = renderSessions();

        await screen.findByRole('button', { name: 'Old thread' });
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]!);

        await waitFor(() => expect(deleteChatSession).toHaveBeenCalledWith('a'));
        expect(onDelete).toHaveBeenCalledWith('a');
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Old thread' })).toBeNull());
        expect(
            flattenChatSessionsPages(
                client.getQueryData<ChatSessionsInfiniteData>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY),
            )?.map((s) => s.sessionId),
        ).toEqual(['b']);
    });

    test('shows a continued conversation once and deletes its earlier threads with it', async () => {
        listChatSessions.mockResolvedValue({
            sessions: [{ ...row('b', 'Now'), continuedFrom: 'a' }, row('a', 'Before'), row('c', 'Other')],
        });
        deleteChatSession.mockResolvedValue({});
        renderSessions();

        await screen.findByRole('button', { name: 'Now' });
        expect(screen.queryByRole('button', { name: 'Before' })).toBeNull();
        fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]!);

        await waitFor(() => expect(deleteChatSession).toHaveBeenCalledTimes(2));
        expect(deleteChatSession.mock.calls.map(([id]) => id)).toEqual(['b', 'a']);
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Now' })).toBeNull());
        expect(screen.queryByRole('button', { name: 'Before' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Other' })).toBeTruthy();
    });

    test('shows the empty state', async () => {
        listChatSessions.mockResolvedValue({ sessions: [] });
        renderSessions();

        expect(await screen.findByText('No archived chats')).toBeTruthy();
    });

    test('retries after a failed load', async () => {
        listChatSessions.mockRejectedValueOnce(new Error('boom')).mockResolvedValue({ sessions: [] });
        renderSessions();

        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
        expect(await screen.findByText('No archived chats')).toBeTruthy();
    });
});
