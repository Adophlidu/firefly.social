import { useQuery } from '@tanstack/react-query';

import { getChatMonthlyUsage } from '#/providers/firefly/agent/ChatUsageApi.js';

export function useChatMonthlyUsage(enabled: boolean) {
    return useQuery({
        queryKey: ['chat-monthly-usage'],
        queryFn: getChatMonthlyUsage,
        enabled,
        // Every chat turn adds to it, so refetch on every open.
        refetchOnMount: 'always',
        meta: { viewerScoped: true },
    });
}
