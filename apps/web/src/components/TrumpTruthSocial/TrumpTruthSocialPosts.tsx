'use client';

import { ExploreSwitchType, ScrollListKey, SocialProfileCategory, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { useExploreDataSwitchConfig } from '#/hooks/useExploreDataSwitchConfig.js';
import { getTrumpTruthSocialPosts } from '#/providers/firefly/endpoint/getTrumpTruthSocialPosts.js';

export function TrumpTruthSocialPosts() {
    const { status, settled } = useExploreDataSwitchConfig(ExploreSwitchType.TruthSocial);
    // Querying before the switch config settles caches an empty page under `false`, which shows "No posts yet" first.
    if (!settled) return <Loading />;
    return <TrumpTruthSocialPostList status={status} />;
}

function TrumpTruthSocialPostList({ status }: { status: boolean }) {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['truth-social', 'posts', status],

        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            if (!status) return createPageable([], indicator);

            const posts = await getTrumpTruthSocialPosts(indicator);
            return posts;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) => data.pages.flatMap((x) => x?.data || []),
    });

    return (
        <ListInPage
            source={Source.Twitter}
            key={SocialProfileCategory.TruthSocial}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No posts yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Profile}:${SocialProfileCategory.TruthSocial}`,
                computeItemKey: (index, post) => `${post.publicationId}-${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, `${ScrollListKey.Profile}:${SocialProfileCategory.TruthSocial}`, {
                        showMore: false,
                    }),
            }}
        />
    );
}
