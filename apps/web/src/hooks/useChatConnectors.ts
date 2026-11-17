import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { listChatConnectors } from '#/providers/firefly/agent/ChatConnectorsApi.js';

const CHAT_CONNECTORS_QUERY_KEY = ['chat-connectors'] as const;

export function invalidateChatConnectors() {
    void queryClient.invalidateQueries({ queryKey: CHAT_CONNECTORS_QUERY_KEY });
}

export function useChatConnectors() {
    return useQuery({
        queryKey: CHAT_CONNECTORS_QUERY_KEY,
        queryFn: listChatConnectors,
        // The consent page runs in another tab; coming back is when a link lands.
        staleTime: 0,
        refetchOnWindowFocus: 'always',
        meta: { viewerScoped: true },
    });
}
