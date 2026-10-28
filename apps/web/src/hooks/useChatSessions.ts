import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { listChatSessions, listChatShares } from '#/libs/ChatSessionsApi.js';

export const CHAT_SESSIONS_QUERY_KEY = ['chat-sessions'] as const;
export const CHAT_ARCHIVED_SESSIONS_QUERY_KEY = ['chat-archived-sessions'] as const;
export const CHAT_SHARES_QUERY_KEY = ['chat-shares'] as const;

export function invalidateChatSessions() {
    void queryClient.invalidateQueries({ queryKey: CHAT_SESSIONS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: CHAT_ARCHIVED_SESSIONS_QUERY_KEY });
}

export function useChatSessions(enabled: boolean) {
    return useQuery({
        queryKey: CHAT_SESSIONS_QUERY_KEY,
        queryFn: async () => {
            const { sessions } = await listChatSessions();
            return sessions;
        },
        enabled,
        // Survives close/reopen (and ChatEmbed remounting across /chat ↔ /chat/:id).
        // Freshness is restored by invalidateChatSessions() when a thread is created.
        staleTime: STALE_TIMES.INFINITY,
    });
}

/** Archived threads for the chat Settings modal. */
export function useArchivedChatSessions(enabled: boolean) {
    return useQuery({
        queryKey: CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
        queryFn: async () => {
            const { sessions } = await listChatSessions({ archived: true });
            return sessions;
        },
        enabled,
        staleTime: STALE_TIMES.INFINITY,
    });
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
