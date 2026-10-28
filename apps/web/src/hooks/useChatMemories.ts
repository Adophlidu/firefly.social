import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { listChatMemories } from '#/providers/firefly/agent/ChatMemoriesApi.js';

const CHAT_MEMORIES_QUERY_KEY = ['chat-memories'] as const;

export function invalidateChatMemories() {
    return queryClient.invalidateQueries({ queryKey: CHAT_MEMORIES_QUERY_KEY });
}

export function useChatMemories(enabled: boolean) {
    return useQuery({
        queryKey: CHAT_MEMORIES_QUERY_KEY,
        queryFn: listChatMemories,
        enabled,
        // The agent writes memories during a chat too, so refetch on every open.
        refetchOnMount: 'always',
        meta: { viewerScoped: true },
    });
}
