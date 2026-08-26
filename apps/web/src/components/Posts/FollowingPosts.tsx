'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { HomeTab, PostType, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { uniqBy } from 'lodash-es';
import { memo } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { mergeThreadPostsWithoutSource } from '#/helpers/mergeThreadPosts.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useDiscoverSources } from '#/hooks/useDiscoverSources.js';
import { useIsLoginDiscoverSource } from '#/hooks/useIsLogin.js';

const FollowingPostsTimeline = memo(function FollowingPostsTimeline() {
    const { sources } = useDiscoverSources(HomeTab.Following);
    const profilesAll = useCurrentProfilesAll();

    const extraKeys = SORTED_SOCIAL_SOURCES.map((x) => (sources.includes(x) ? profilesAll[x]?.profileId : null) || '-');
    const queryResult = useMultiInfiniteQueryPageable(
        ['posts', Source.Posts, 'following', ...extraKeys],
        sources.map((source) => ({
            key: source,
            // Lens has been flaky/slow lately; drop it after 3s instead of stalling the whole feed.
            timeout: source === Source.Lens ? 3 * 1000 : undefined,
            async queryFn({ pageParam, signal }) {
                const indicator = createIndicator(undefined, pageParam);
                const profile = profilesAll[source];
                if (!profile?.profileId) return createPageable(EMPTY_LIST, indicator);

                const provider = resolveSocialMediaProvider(source);
                return provider.discoverPostsById(profile.profileId, pageParam ? indicator : undefined, signal);
            },
        })),
        (data) => {
            const posts = data.pages.flatMap((page) =>
                page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
            );
            const uniqPosts = uniqBy(posts, (post) => {
                if (post.mirrors?.length || post.type === PostType.Mirror) return `${post.postId}:mirror`;
                return post.postId;
            });
            return mergeThreadPostsWithoutSource(uniqPosts);
        },
        {
            gcTime: 10 * 60 * 1000,
            staleTime: 5 * 60 * 1000,
        },
    );

    return (
        <ListInPage
            source={Source.Posts}
            key={Source.Posts}
            queryResult={queryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Following}:${Source.Posts}`,
                computeItemKey: (index, post) => `${post.postId}-${index}`,
                itemContent: (index, post) =>
                    getPostItemContent(index, post, `${ScrollListKey.Following}:${Source.Posts}`),
            }}
            NoResultsFallbackProps={{
                className: 'md:pt-[228px] max-md:py-20',
                message: (
                    <div className="mt-10">
                        <Trans>Follow more friends to continue exploring on {resolveSourceName(Source.Posts)}.</Trans>
                    </div>
                ),
            }}
        />
    );
});

export const FollowingPosts = memo(function FollowingPosts() {
    const asyncStatusAll = useAsyncStatusAll();
    const isLogin = useIsLoginDiscoverSource();

    if (asyncStatusAll) return <Loading />;
    if (!isLogin) return <NotLoginFallback source={Source.Posts} />;

    return <FollowingPostsTimeline />;
});
