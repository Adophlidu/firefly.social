'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey } from '@dimensiondev/enums';
import { createIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { getFollowInList } from '#/components/FollowInList.js';
import { ListInPage } from '#/components/ListInPage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function FollowingList({ profileId, source }: { profileId: string; source: SocialSource }) {
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['profiles', source, 'following', profileId],
        async queryFn({ pageParam, signal }) {
            const provider = resolveSocialMediaProvider(source);
            return provider.getFollowings(profileId, createIndicator(undefined, pageParam), signal);
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => (lastPage as Pageable<Profile, PageIndicator>)?.nextIndicator?.id,
        select: (data) => data.pages.flatMap((page) => page?.data ?? []),
    });

    return (
        <ListInPage
            source={source}
            key={source}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>Not following anyone yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Following}:${source}:${profileId}`,
                key: `${ScrollListKey.Following}:${source}:${profileId}`,
                computeItemKey: (index, item: Profile) => `${item.profileId}-${index}`,
                itemContent: (index, item) =>
                    getFollowInList(index, item, `${ScrollListKey.Following}:${source}:${profileId}`),
            }}
        />
    );
}
