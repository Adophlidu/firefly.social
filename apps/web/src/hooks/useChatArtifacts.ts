import { useInfiniteQuery } from '@tanstack/react-query';

import { listChatArtifacts } from '#/libs/ChatSessionsApi.js';

/** The caller's file library, filtered by a title search, one cursor page at a time. */
export function useChatArtifacts(query: string) {
    return useInfiniteQuery({
        queryKey: ['chat-artifacts', query],
        queryFn: ({ pageParam }) => listChatArtifacts({ q: query || undefined, cursor: pageParam }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
        // A chat can add files at any moment; show the cached rows and refetch on every open.
        staleTime: 0,
    });
}
