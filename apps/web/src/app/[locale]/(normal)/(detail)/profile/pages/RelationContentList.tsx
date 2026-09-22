'use client';

import type { ProfileCategory } from '@dimensiondev/enums';
import { FollowCategory } from '@dimensiondev/enums';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';

import { FollowersList } from '#/app/[locale]/(normal)/(detail)/profile/pages/FollowersList.js';
import { FollowingList } from '#/app/[locale]/(normal)/(detail)/profile/pages/FollowingList.js';
import { MutualFollowersList } from '#/app/[locale]/(normal)/(detail)/profile/pages/MutualFollowersList.js';
import { ProfileRelationContext } from '#/hooks/useProfileRelationContext.js';

interface RelationContentListProps {
    category: ProfileCategory;
}

export function RelationContentList({ category }: RelationContentListProps) {
    const { profile } = ProfileRelationContext.useContainer();
    if (!profile) {
        return (
            <NoResultsFallback
                message={
                    <p className="mt-10">
                        <Trans>There is no data available for display.</Trans>
                    </p>
                }
            />
        );
    }

    const followCategory = category as FollowCategory;
    switch (followCategory) {
        case FollowCategory.Following:
            return <FollowingList profileId={profile.profileId} source={profile.source} />;
        case FollowCategory.Followers:
            return <FollowersList profileId={profile.profileId} source={profile.source} />;
        case FollowCategory.Mutuals:
            return <MutualFollowersList profileId={profile.profileId} source={profile.source} />;
        default:
            safeUnreachable(followCategory);
            return (
                <NoResultsFallback
                    message={
                        <p className="mt-10">
                            <Trans>There is no data available for display.</Trans>
                        </p>
                    }
                />
            );
    }
}
