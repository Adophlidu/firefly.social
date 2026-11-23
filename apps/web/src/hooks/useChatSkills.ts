import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { getChatSkill, listChatSkills } from '#/providers/firefly/agent/ChatSkillsApi.js';

const CHAT_SKILLS_QUERY_KEY = ['chat-skills'] as const;

export function invalidateChatSkills() {
    return queryClient.invalidateQueries({ queryKey: CHAT_SKILLS_QUERY_KEY });
}

export function useChatSkills() {
    return useQuery({
        queryKey: CHAT_SKILLS_QUERY_KEY,
        queryFn: listChatSkills,
        // Skills are also saved and installed from a chat, so refetch on every open.
        refetchOnMount: 'always',
        meta: { viewerScoped: true },
    });
}

/** One skill's versions and the chosen version's text; shares the list's key so a mutation refreshes both. */
export function useChatSkill(name: string, version?: number) {
    return useQuery({
        queryKey: [...CHAT_SKILLS_QUERY_KEY, name, version ?? 'live'],
        queryFn: () => getChatSkill(name, version),
        meta: { viewerScoped: true },
    });
}
