'use client';

import { FollowCategory, Source } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { EntityHoverCardSkeleton } from '@dimensiondev/ui/hover-card/EntityHoverCardSkeleton';
import { ProfileHoverCard } from '@dimensiondev/ui/hover-card/ProfileHoverCard';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { FollowButton } from '#/components/Profile/FollowButton.js';
import { ProfileVerifyBadge } from '#/components/ProfileVerifyBadge/index.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useDefiUnitedBadgeByProfile } from '#/hooks/useDefiUnitedBadge.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface ProfileCardProps {
    identity: FireflyIdentity;
    defaultProfile?: Profile;
}

export const ProfileCard = memo<ProfileCardProps>(function ProfileCard({ identity, defaultProfile }) {
    const { id, source } = identity;

    const myProfile = useCurrentProfile(narrowToSocialSource(source));
    const queryKey = [Source.Lens, Source.Twitter, Source.Bsky].includes(source)
        ? ['profile', source, id, 'tippy']
        : ['profile', source, id];
    const { data: profile, isLoading } = useQuery({
        queryKey,
        staleTime: STALE_TIMES.MINUTE_10,

        queryFn: async () => {
            if (!id || !source) return;
            const provider = resolveSocialMediaProvider(narrowToSocialSource(source));
            return provider.getProfileByIdOrHandle(id, true);
        },
        initialData: defaultProfile,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
    const { data: defiUnitedTier } = useDefiUnitedBadgeByProfile(profile);
    const isDarkMode = useIsDarkMode();

    if (isLoading) return <EntityHoverCardSkeleton />;
    if (!profile) return null;

    // Only Farcaster and Lens have follow-list pages.
    const hasFollowLists = profile.source === Source.Farcaster || profile.source === Source.Lens;

    return (
        <ProfileHoverCard
            source={profile.source}
            displayName={profile.displayName}
            handle={profile.handle}
            avatarUrl={profile.pfp || getStampAvatarByProfileId(profile.source, profile.profileId)}
            href={getProfileUrl(profile)}
            followingCount={profile.followingCount}
            followerCount={profile.followerCount}
            followingHref={hasFollowLists ? getProfileUrl(profile, FollowCategory.Following) : undefined}
            followersHref={hasFollowLists ? getProfileUrl(profile, FollowCategory.Followers) : undefined}
            bio={
                profile.bio ? (
                    <BioMarkup source={profile.source} profile={profile}>
                        {profile.bio}
                    </BioMarkup>
                ) : null
            }
            badges={
                <>
                    <ProfileVerifyBadge profile={profile} className="flex shrink-0 items-center space-x-1" />
                    {defiUnitedTier ? (
                        <DefiUnitedBadge
                            tier={defiUnitedTier.tier}
                            symbol={defiUnitedTier.symbol}
                            amount={defiUnitedTier.amount}
                            className="shrink-0"
                        />
                    ) : null}
                </>
            }
            action={
                isSameProfile(myProfile, profile) ? null : (
                    <FollowButton style={{ height: 36 }} className="min-h-9 w-full" profile={profile} />
                )
            }
            isDark={isDarkMode}
            LinkComponent={Link}
        />
    );
});
