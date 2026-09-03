import type { SocialSource } from '@dimensiondev/enums';
import { NotFoundError } from '@dimensiondev/utils/error';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { createIndicator } from '@dimensiondev/utils/pageable';
import type { QueryKey } from '@tanstack/react-query';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation.js';

import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';

type SocialMediaProvider = ReturnType<typeof resolveSocialMediaProvider>;

interface UseEngagementListOptions<T> {
    queryKey: QueryKey;
    postId: string;
    source: SocialSource;
    /** Pull one page of engagement items (reactor profiles, quote posts, …). */
    fetchPage: (
        provider: SocialMediaProvider,
        postId: string,
        indicator: PageIndicator,
    ) => Promise<Pageable<T, PageIndicator>>;
}

/**
 * Shared infinite-query wiring for the post engagement lists: resolve the
 * provider, page through it, map a `NotFoundError` to `notFound()`, and flatten
 * pages into a single item array.
 */
export function useEngagementList<T>({ queryKey, postId, source, fetchPage }: UseEngagementListOptions<T>) {
    return useSuspenseInfiniteQuery({
        queryKey,
        queryFn: async ({ pageParam }) => {
            try {
                const provider = resolveSocialMediaProvider(source);
                return await fetchPage(provider, postId, createIndicator(undefined, pageParam));
            } catch (error) {
                if (error instanceof NotFoundError) {
                    notFound();
                }
                throw error;
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select(data) {
            return data.pages.flatMap((x) => x.data);
        },
    });
}
