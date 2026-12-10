import { useQuery } from '@tanstack/react-query';

import { probeChatSandboxReset } from '#/providers/firefly/agent/ChatSandboxApi.js';

/** True once the agent confirms it supports resetting the user's computer; false while unknown. */
export function useChatSandboxResetSupported() {
    const { data } = useQuery({
        queryKey: ['chat-sandbox-reset-supported'],
        queryFn: probeChatSandboxReset,
        staleTime: Infinity,
        retry: false,
        meta: { viewerScoped: true },
    });
    return data === true;
}
