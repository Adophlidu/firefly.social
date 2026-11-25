import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { getPostsSelector } from '#/helpers/getPostsSelector.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface CollectedListProps {
    profileId: string;
    source: SocialSource;
}

export function CollectedList({ profileId, source }: CollectedListProps) {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['posts', source, 'bookmarks', profileId],
        queryFn: async ({ pageParam }) => {
            if (!profileId) return createPageable<Post>(EMPTY_LIST, createIndicator());

            const provider = resolveSocialMediaProvider(source);
            const posts = await provider.getCollectedPostsByProfileId(profileId, createIndicator(undefined, pageParam));

            return posts;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: getPostsSelector(source),
    });

    return (
        <ListInPage
            source={source}
            key={source}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No collected posts yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Collected}:${profileId}`,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, `${ScrollListKey.Collected}:${profileId}`),
            }}
        />
    );
}
