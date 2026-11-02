/// @vitest-environment jsdom

import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createQueryClientWrapper, createTestQueryClient } from '@tests/fixtures/queryClient.js';

import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    CHAT_BOOKMARKED_SESSIONS_QUERY_KEY,
    CHAT_SESSIONS_QUERY_KEY,
    type ChatSessionsInfiniteData,
    useArchivedChatSessions,
    useBookmarkedChatSessions,
    useChatSessions,
} from '#/hooks/useChatSessions.js';
import { CHAT_SESSIONS_PAGE_SIZE, listChatSessions, type ChatSessionRow } from '#/libs/ChatSessionsApi.js';

vi.mock('#/libs/ChatSessionsApi.js', async (importOriginal) => {
    const actual = await importOriginal<typeof import('#/libs/ChatSessionsApi.js')>();
    return {
        ...actual,
        listChatSessions: vi.fn(),
    };
});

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

function pages(rows: ChatSessionRow[], nextCursor?: string): ChatSessionsInfiniteData {
    return {
        pages: [{ sessions: rows, ...(nextCursor !== undefined ? { nextCursor } : {}) }],
        pageParams: [undefined],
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
        expect(fetchSessions).toHaveBeenCalledWith({ archived: false, cursor: undefined });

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
        queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, pages(rows));

        const { result } = renderHook(() => useChatSessions(true), { wrapper: createQueryClientWrapper(queryClient) });

        expect(result.current.data).toEqual(rows);
        expect(result.current.isLoading).toBe(false);
        expect(fetchSessions).not.toHaveBeenCalled();
    });

    it('loads the next page when fetchNextPage is called', async () => {
        fetchSessions
            .mockResolvedValueOnce({ sessions: [session({ sessionId: 's1' })], nextCursor: '40' })
            .mockResolvedValueOnce({ sessions: [session({ sessionId: 's2' })] });

        const { result } = renderHook(() => useChatSessions(true), {
            wrapper: createQueryClientWrapper(),
        });

        await waitFor(() => expect(result.current.data).toEqual([session({ sessionId: 's1' })]));
        expect(result.current.hasNextPage).toBe(true);

        await result.current.fetchNextPage();

        await waitFor(() =>
            expect(result.current.data).toEqual([session({ sessionId: 's1' }), session({ sessionId: 's2' })]),
        );
        expect(fetchSessions).toHaveBeenNthCalledWith(2, { archived: false, cursor: '40' });
        expect(result.current.hasNextPage).toBe(false);
        expect(CHAT_SESSIONS_PAGE_SIZE).toBe(40);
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
        expect(fetchSessions).toHaveBeenCalledWith({ archived: true, cursor: undefined });
        expect(fetchSessions).toHaveBeenCalledTimes(1);
    });

    it('reuses a cached archived list without refetching', async () => {
        const rows = [session({ sessionId: 'a1', isArchived: true })];
        fetchSessions.mockResolvedValue({ sessions: rows });
        const queryClient = createTestQueryClient();
        queryClient.setQueryData(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, pages(rows));

        const { result } = renderHook(() => useArchivedChatSessions(true), {
            wrapper: createQueryClientWrapper(queryClient),
        });

        expect(result.current.data).toEqual(rows);
        expect(result.current.isLoading).toBe(false);
        expect(fetchSessions).not.toHaveBeenCalled();
    });
});

describe('useBookmarkedChatSessions', () => {
    it('fetches with bookmarked=true, pages, and keeps a separate cache key', async () => {
        const first = session({ sessionId: 'b1', isBookmarked: true });
        const second = session({ sessionId: 'b2', isBookmarked: true });
        fetchSessions
            .mockResolvedValueOnce({ sessions: [first], nextCursor: '40' })
            .mockResolvedValueOnce({ sessions: [second] });
        const queryClient = createTestQueryClient();

        const { result } = renderHook(() => useBookmarkedChatSessions(true), {
            wrapper: createQueryClientWrapper(queryClient),
        });

        await waitFor(() => expect(result.current.data).toEqual([first]));
        expect(fetchSessions).toHaveBeenCalledWith({ bookmarked: true, cursor: undefined });

        await result.current.fetchNextPage();

        await waitFor(() => expect(result.current.data).toEqual([first, second]));
        expect(fetchSessions).toHaveBeenNthCalledWith(2, { bookmarked: true, cursor: '40' });
        expect(queryClient.getQueryData(CHAT_SESSIONS_QUERY_KEY)).toBeUndefined();
        expect(queryClient.getQueryData(CHAT_BOOKMARKED_SESSIONS_QUERY_KEY)).toBeDefined();
    });
});
