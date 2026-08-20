/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_SESSIONS_QUERY_KEY, useChatSessions } from '#/hooks/useChatSessions.js';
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

function createWrapper(queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
    return function Wrapper({ children }: { children: ReactNode }) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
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
            wrapper: createWrapper(),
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
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, rows);

        const { result } = renderHook(() => useChatSessions(true), { wrapper: createWrapper(queryClient) });

        expect(result.current.data).toEqual(rows);
        expect(result.current.isLoading).toBe(false);
        expect(fetchSessions).not.toHaveBeenCalled();
    });
});
