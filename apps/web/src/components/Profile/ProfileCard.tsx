'use client';

import { FollowCategory, Source } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { FollowButton } from '#/components/Profile/FollowButton.js';
import { FollowersLink } from '#/components/Profile/FollowersLink.js';
import { ProfileVerifyBadge } from '#/components/ProfileVerifyBadge/index.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useDefiUnitedBadgeByProfile } from '#/hooks/useDefiUnitedBadge.js';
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

    if (isLoading) {
        return (
            <div className="w-[350px] rounded-2xl border border-secondaryLine bg-primaryBottom p-4">
                <div className="flex animate-pulse flex-col gap-3">
                    <div className="flex items-center gap-3">
                        <div className="size-14 shrink-0 rounded-full bg-third" />
                        <div className="flex flex-1 flex-col gap-2">
                            <div className="h-4 w-[140px] rounded bg-third" />
                            <div className="h-3 w-[100px] rounded bg-third" />
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="h-3 w-full rounded bg-third" />
                        <div className="h-3 w-2/3 rounded bg-third" />
                    </div>
                    <div className="h-3 w-[160px] rounded bg-third" />
                    <div className="h-9 w-full rounded-xl bg-third" />
                </div>
            </div>
        );
    }

    if (!profile) return null;

    const url = getProfileUrl(profile);

    return (
        <ClickableArea className="flex w-[350px] flex-col gap-3 rounded-2xl border border-secondaryLine bg-primaryBottom p-4">
            <div className="flex items-center gap-3">
                <Link href={url} className="shrink-0">
                    <Avatar
                        src={profile.pfp || getStampAvatarByProfileId(profile.source, profile.profileId)}
                        alt="avatar"
                        size={56}
                        className="size-14 cursor-pointer rounded-full"
                    />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-1">
                        <Link
                            href={url}
                            className="min-w-0 cursor-pointer truncate text-base font-bold leading-6 text-lightMain hover:underline"
                        >
                            {profile.displayName}
                        </Link>
                        <ProfileVerifyBadge profile={profile} className="flex shrink-0 items-center space-x-1" />
                        {defiUnitedTier ? (
                            <DefiUnitedBadge
                                tier={defiUnitedTier.tier}
                                symbol={defiUnitedTier.symbol}
                                amount={defiUnitedTier.amount}
                                className="shrink-0"
                            />
                        ) : null}
                        <SocialSourceIcon source={profile.source} className="shrink-0" size={16} />
                    </div>
                    <Link href={url} className="cursor-pointer truncate text-sm leading-5 text-secondary">
                        @{profile.handle}
                    </Link>
                </div>
            </div>

            {profile.bio ? (
                <BioMarkup
                    className="line-clamp-3 break-words text-sm leading-5 text-lightMain"
                    source={profile.source}
                    profile={profile}
                >
                    {profile.bio}
                </BioMarkup>
            ) : null}

            <div className="flex gap-4 text-sm leading-5">
                <Link
                    href={getProfileUrl(profile, FollowCategory.Following)}
                    className={cn('hover:underline', {
                        'pointer-events-none': profile.source !== Source.Farcaster && profile.source !== Source.Lens,
                    })}
                >
                    <data value={profile.followingCount}>
                        <span className="font-bold text-lightMain">{nFormatter(profile.followingCount)} </span>
                        <span className="text-secondary">
                            <Trans>Following</Trans>
                        </span>
                    </data>
                </Link>
                <FollowersLink profile={profile} />
            </div>

            {!isSameProfile(myProfile, profile) ? (
                <FollowButton style={{ height: 36 }} className="min-h-9 w-full" profile={profile} />
            ) : null}
        </ClickableArea>
    );
});
