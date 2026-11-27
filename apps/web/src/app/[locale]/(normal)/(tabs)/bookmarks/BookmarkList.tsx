'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { getPostItemContent } from '#/components/VirtualList/getPostItemContent.js';
import { getPostsSelector } from '#/helpers/getPostsSelector.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';

interface Props {
    source: SocialSource;
}

export function BookmarkList({ source }: Props) {
    const isLogin = useIsLogin(source);
    const profile = useCurrentProfile(source);
    const query = useInfiniteQuery({
        queryKey: ['posts', source, 'bookmark', profile?.profileId],
        queryFn: async ({ pageParam }) => {
            if (!isLogin) return;
            if (source === Source.Farcaster && !fireflySessionHolder.session) {
                return;
            }
            const provider = resolveSocialMediaProvider(source);
            const result = await provider.getBookmarks(createIndicator(undefined, pageParam));
            return result;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: getPostsSelector(source),
    });

    if (!query.data && query.isFetching) return <Loading />;

    return (
        <ListInPage
            source={source}
            loginRequired
            key={source}
            queryResult={{ ...query, data: query.data ?? [], isError: false }}
            NoResultsFallbackProps={{ message: <Trans>No bookmarked posts yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Bookmark}:${source}`,
                computeItemKey: (index, post) => `${post.publicationId}-${post.postId}-${index}`,
                itemContent: (index, post) => getPostItemContent(index, post, `${ScrollListKey.Bookmark}:${source}`),
            }}
        />
    );
}
