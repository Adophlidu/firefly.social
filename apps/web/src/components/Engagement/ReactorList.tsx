import { EngagementType, ScrollListKey } from '@dimensiondev/enums';

import type { PostEngagementListProps } from '#/components/Engagement/type.js';
import { useEngagementList } from '#/components/Engagement/useEngagementList.js';
import { ListInPage } from '#/components/ListInPage.js';
import { ProfileInList } from '#/components/ProfileInList.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

function getReactorContent(index: number, profile: Profile, listKey: string) {
    return <ProfileInList key={profile.profileId} profile={profile} index={index} listKey={listKey} />;
}

/**
 * Paginated list of the profiles that engaged with a post — Likes, or
 * Reposts / Recasts / Mirrors.
 */
export function ReactorList({ postId, type, source }: PostEngagementListProps) {
    const queryResult = useEngagementList({
        queryKey: ['profiles', source, 'engagements', type, postId],
        postId,
        source,
        fetchPage: (provider, id, indicator) =>
            type === EngagementType.Likes
                ? provider.getLikeReactors(id, indicator)
                : provider.getRepostReactors(id, indicator),
    });

    const listKey = `${ScrollListKey.Engagement}:${postId}:${type}`;
    return (
        <ListInPage
            source={source}
            key={type}
            queryResult={queryResult}
            VirtualListProps={{
                listKey,
                computeItemKey: (index, profile) => `${profile.profileId}-${index}`,
                itemContent: (index, profile) => getReactorContent(index, profile, listKey),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}
