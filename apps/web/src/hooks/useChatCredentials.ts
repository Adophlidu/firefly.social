import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { listChatCredentials } from '#/providers/firefly/agent/ChatCredentialsApi.js';

export const CHAT_CREDENTIALS_QUERY_KEY = ['chat-credentials'] as const;

export function invalidateChatCredentials() {
    void queryClient.invalidateQueries({ queryKey: CHAT_CREDENTIALS_QUERY_KEY });
}

export function useChatCredentials(enabled: boolean) {
    return useQuery({
        queryKey: CHAT_CREDENTIALS_QUERY_KEY,
        queryFn: listChatCredentials,
        enabled,
        // Survives modal close/reopen; a connect/disconnect invalidates it explicitly.
        staleTime: STALE_TIMES.INFINITY,
    });
}
