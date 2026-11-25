'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { ScrollListKey } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { getFollowInList } from '#/components/FollowInList.js';
import { ListInPage } from '#/components/ListInPage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function MutualFollowersList({ profileId, source }: { profileId: string; source: SocialSource }) {
    const myProfile = useCurrentProfile(source);

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['profiles', source, 'mutual-followers', myProfile?.profileId, profileId],
        async queryFn({ pageParam }) {
            const provider = resolveSocialMediaProvider(source);
            return provider.getMutualFollowers(profileId, createIndicator(undefined, pageParam));
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage?.nextIndicator?.id,
        select: (data) => data.pages.flatMap((page) => page?.data ?? EMPTY_LIST),
    });

    return (
        <ListInPage
            source={source}
            key={source}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No mutual followers</Trans> }}
            VirtualListProps={{
                key: `${ScrollListKey.MutualFollowers}:${source}:${profileId}`,
                computeItemKey: (index, item: Profile) => `${item.profileId}-${index}`,
                itemContent: (index, item: Profile) => getFollowInList(index, item),
            }}
        />
    );
}
