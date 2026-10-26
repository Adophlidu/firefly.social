/// @vitest-environment jsdom

import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createQueryClientWrapper, createTestQueryClient } from '@tests/fixtures/queryClient.js';

import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    CHAT_SESSIONS_QUERY_KEY,
    useArchivedChatSessions,
    useChatSessions,
} from '#/hooks/useChatSessions.js';
import { listChatSessions, type ChatSessionRow } from '#/libs/ChatSessionsApi.js';

vi.mock('#/libs/ChatSessionsApi.js', () => ({
    listChatSessions: vi.fn(),
}));

const fetchSessions = vi.mocked(listChatSessions);

function session(over: Partial<ChatSessionRow> & { sessionId: string }): ChatSessionRow {
    return {
        channel: null,
        title: 'A conversation',
        isPinned: false,
        pinnedAt: null,
        isArchived: false,
        archivedAt: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        ...over,
    };
}

beforeEach(() => {
    fetchSessions.mockReset();
});

describe('useChatSessions', () => {
    it('fetches once when the drawer opens and keeps the list on reopen', async () => {
        const rows = [session({ sessionId: 's1' })];
        fetchSessions.mockResolvedValue({ sessions: rows });

        const { result, rerender } = renderHook(({ open }: { open: boolean }) => useChatSessions(open), {
            wrapper: createQueryClientWrapper(),
            initialProps: { open: true },
        });

        await waitFor(() => expect(result.current.data).toEqual(rows));
        expect(fetchSessions).toHaveBeenCalledTimes(1);

        rerender({ open: false });
        rerender({ open: true });

        expect(result.current.data).toEqual(rows);
        expect(result.current.isLoading).toBe(false);
        expect(fetchSessions).toHaveBeenCalledTimes(1);
    });

    it('reuses a cached list immediately after the host remounts', async () => {
        const rows = [session({ sessionId: 's1' })];
        fetchSessions.mockResolvedValue({ sessions: rows });
        const queryClient = createTestQueryClient();
        queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, rows);

        const { result } = renderHook(() => useChatSessions(true), { wrapper: createQueryClientWrapper(queryClient) });

        expect(result.current.data).toEqual(rows);
        expect(result.current.isLoading).toBe(false);
        expect(fetchSessions).not.toHaveBeenCalled();
    });
});

describe('useArchivedChatSessions', () => {
    it('fetches with archived=true and keeps a separate cache key', async () => {
        const rows = [session({ sessionId: 'a1', isArchived: true })];
        fetchSessions.mockResolvedValue({ sessions: rows });

        const { result } = renderHook(() => useArchivedChatSessions(true), {
            wrapper: createQueryClientWrapper(),
        });

        await waitFor(() => expect(result.current.data).toEqual(rows));
        expect(fetchSessions).toHaveBeenCalledWith({ archived: true });
        expect(fetchSessions).toHaveBeenCalledTimes(1);
    });

    it('reuses a cached archived list without refetching', async () => {
        const rows = [session({ sessionId: 'a1', isArchived: true })];
        fetchSessions.mockResolvedValue({ sessions: rows });
        const queryClient = createTestQueryClient();
        queryClient.setQueryData(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, rows);

        const { result } = renderHook(() => useArchivedChatSessions(true), {
            wrapper: createQueryClientWrapper(queryClient),
        });

        expect(result.current.data).toEqual(rows);
        expect(result.current.isLoading).toBe(false);
        expect(fetchSessions).not.toHaveBeenCalled();
    });
});
