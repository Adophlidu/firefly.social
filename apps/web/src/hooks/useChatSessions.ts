import { getKnownThreadChain, hideContinuedThreads, resolveThreadChain } from '@dimensiondev/utils/chatThreads';
import { type InfiniteData, type QueryClient, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import {
    type ChatSessionRow,
    type ChatSessionsPage,
    getChatSession,
    listChatSessions,
    listChatShares,
} from '#/libs/ChatSessionsApi.js';

export const CHAT_SESSIONS_QUERY_KEY = ['chat-sessions'] as const;
export const CHAT_ARCHIVED_SESSIONS_QUERY_KEY = ['chat-archived-sessions'] as const;
export const CHAT_BOOKMARKED_SESSIONS_QUERY_KEY = ['chat-bookmarked-sessions'] as const;
export const CHAT_SHARES_QUERY_KEY = ['chat-shares'] as const;

export type ChatSessionsInfiniteData = InfiniteData<ChatSessionsPage, string | undefined>;

export function invalidateChatSessions() {
    void queryClient.invalidateQueries({ queryKey: CHAT_SESSIONS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: CHAT_ARCHIVED_SESSIONS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: CHAT_BOOKMARKED_SESSIONS_QUERY_KEY });
}

/** The chat iframe toggled a bookmark; the Chats list does not change. */
export function invalidateBookmarkedChatSessions() {
    void queryClient.invalidateQueries({ queryKey: CHAT_BOOKMARKED_SESSIONS_QUERY_KEY });
}

/** Flatten every loaded page into one list (order preserved). */
export function flattenChatSessionsPages(data: ChatSessionsInfiniteData | undefined): ChatSessionRow[] | undefined {
    if (!data) return undefined;
    return data.pages.flatMap((page) => page.sessions);
}

/**
 * Map or drop rows across every cached page. Used for optimistic rename / pin /
 * archive / delete so the infinite-query shape stays intact.
 */
export function mapChatSessionsPages(
    current: ChatSessionsInfiniteData | undefined,
    mapSession: (session: ChatSessionRow) => ChatSessionRow | null,
): ChatSessionsInfiniteData | undefined {
    if (!current) return current;
    return {
        ...current,
        pages: current.pages.map((page) => ({
            ...page,
            sessions: page.sessions.flatMap((session) => {
                const next = mapSession(session);
                return next ? [next] : [];
            }),
        })),
    };
}

function getCachedChatSessions(client: QueryClient): ChatSessionRow[] {
    return [CHAT_SESSIONS_QUERY_KEY, CHAT_BOOKMARKED_SESSIONS_QUERY_KEY, CHAT_ARCHIVED_SESSIONS_QUERY_KEY].flatMap(
        (queryKey) => flattenChatSessionsPages(client.getQueryData(queryKey)) ?? [],
    );
}

/** The ids a conversation's row stands for among the loaded rows: its own and the threads it continues. */
export function getListedChatThreads(client: QueryClient, sessionId: string): ReadonlySet<string> {
    return new Set(getKnownThreadChain(sessionId, getCachedChatSessions(client)));
}

/** Runs `request` on a conversation's thread and on every earlier one it continues. */
export async function forEachChatThread(
    client: QueryClient,
    sessionId: string,
    request: (sessionId: string) => Promise<unknown>,
): Promise<void> {
    // Resolved first: deleting a thread removes its link to the earlier one.
    const chain = await resolveThreadChain(
        sessionId,
        getCachedChatSessions(client),
        async (id) => (await getChatSession(id)).session,
    );
    await Promise.all(chain.map((id) => request(id)));
}

function useChatSessionsInfinite(
    queryKey: readonly string[],
    filter: { archived?: boolean; bookmarked?: boolean },
    enabled: boolean,
) {
    return useInfiniteQuery({
        queryKey,
        queryFn: async ({ pageParam }) => listChatSessions({ ...filter, cursor: pageParam }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (last) => last.nextCursor,
        enabled,
        // Survives close/reopen (and ChatEmbed remounting across /chat ↔ /chat/:id).
        // Freshness is restored by invalidateChatSessions() when a thread is created.
        staleTime: STALE_TIMES.INFINITY,
        select: (data) => ({
            sessions: hideContinuedThreads(flattenChatSessionsPages(data) ?? []),
        }),
    });
}

export function useChatSessions(enabled: boolean) {
    const query = useChatSessionsInfinite(CHAT_SESSIONS_QUERY_KEY, { archived: false }, enabled);
    return {
        ...query,
        // `undefined` until the first page resolves — matches the drawer's loading state.
        data: query.isPending && !query.data ? undefined : query.data?.sessions,
    };
}

/** Archived threads for the chat Settings modal. */
export function useArchivedChatSessions(enabled: boolean) {
    const query = useChatSessionsInfinite(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, { archived: true }, enabled);
    return {
        ...query,
        data: query.isPending && !query.data ? undefined : query.data?.sessions,
    };
}

/** Bookmarked threads for the history drawer's Bookmarks tab. */
export function useBookmarkedChatSessions(enabled: boolean) {
    const query = useChatSessionsInfinite(CHAT_BOOKMARKED_SESSIONS_QUERY_KEY, { bookmarked: true }, enabled);
    return {
        ...query,
        data: query.isPending && !query.data ? undefined : query.data?.sessions,
    };
}

/** Live share links for the chat Settings modal; refetched on each open since links are minted inside the iframe. */
export function useChatShares(enabled: boolean) {
    return useQuery({
        queryKey: CHAT_SHARES_QUERY_KEY,
        queryFn: async () => {
            const { shares } = await listChatShares();
            return shares;
        },
        enabled,
    });
}
