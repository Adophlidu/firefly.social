'use client';

import { Source } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { UserAddIcon } from '@dimensiondev/icons/UserAddIcon';
import { UserCheckIcon } from '@dimensiondev/icons/UserCheckIcon';
import { UsersIcon } from '@dimensiondev/icons/UsersIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useState } from 'react';

import { ToggleBlockedProfileButton } from '#/components/Actions/ToggleBlockedProfileButton.js';
import { ToggleMutedProfileButton } from '#/components/Actions/ToggleMutedProfileButton.js';
import { ToggleFollowButton } from '#/components/Profile/ToggleFollowButton.js';
import { useIsProfileMuted } from '#/hooks/useIsProfileMuted.js';
import { useWatchProfileFollowStatus } from '#/hooks/useWatchProfileFollowStatus.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

enum State {
    Follow = 'Follow',
    Unfollow = 'Unfollow',
    Following = 'Following',
    FollowPending = 'FollowPending',
}

interface FollowButtonProps extends Omit<ClickableButtonProps, 'children'> {
    profile: Profile;
    variant?: 'text' | 'icon';
    hasMutedButton?: boolean;
    followButtonClassName?: string;
    followingButtonClassName?: string;
    autoQueryMuted?: boolean;
    watching?: boolean;
}

export const FollowButton = memo(function FollowButton({
    variant = 'text',
    profile,
    className,
    followButtonClassName = '',
    followingButtonClassName = '',
    hasMutedButton = true,
    autoQueryMuted = true,
    watching,
    ...rest
}: FollowButtonProps) {
    const isMedium = useIsMedium();
    const [hovering, setHovering] = useState(false);
    const muted = useIsProfileMuted(
        profile.source,
        profile.profileId,
        profile.viewerContext?.muting,
        hasMutedButton && profile.viewerContext?.muting === undefined && autoQueryMuted,
    );
    const isFollowing = useWatchProfileFollowStatus(profile, watching);

    const isFollowedBy = !!profile.viewerContext?.followedBy;
    const isPending = !!profile.viewerContext?.followPending;

    const buttonLabelRender = useCallback(
        (showSuperFollow: boolean, loading: boolean) => {
            if (loading) return <LoadingIcon size="sm" />;
            if (variant === 'text') {
                if (isFollowing) return hovering && !loading ? <Trans>Unfollow</Trans> : <Trans>Following</Trans>;
                return showSuperFollow ? (
                    <Trans>Super Follow</Trans>
                ) : isFollowedBy ? (
                    <Trans>Follow Back</Trans>
                ) : (
                    <Trans>Follow</Trans>
                );
            }
            if (isFollowing) return <UserCheckIcon className="size-4 shrink-0" />;
            if (isFollowedBy) return <UsersIcon className="size-4 shrink-0" />;
            return <UserAddIcon className="size-4 shrink-0" />;
        },
        [hovering, isFollowing, isFollowedBy, variant],
    );
    if (profile.viewerContext?.blocking) {
        return (
            <ToggleBlockedProfileButton
                variant={variant}
                profile={profile}
                className={cn('rounded-lg px-5', className)}
                {...rest}
            />
        );
    }

    if (profile.source === Source.Twitter && profile.viewerContext?.followPending) {
        return (
            <ActionButton
                variant="secondary"
                size="sm"
                className={cn('cursor-default', { 'w-8 min-w-0 px-0': variant === 'icon' }, className)}
                {...rest}
            >
                {variant === 'icon' ? <ClockIcon className="size-4 shrink-0" /> : <Trans>Pending</Trans>}
            </ActionButton>
        );
    }

    if (hasMutedButton && muted) {
        return (
            <ToggleMutedProfileButton
                variant={variant}
                muted={muted}
                profile={profile}
                className={cn('rounded-lg px-5', className)}
                {...rest}
            />
        );
    }

    const variantClassName = {
        text: 'min-w-[112px] box-border px-5 whitespace-nowrap',
        icon: 'w-8 max-w-8',
    }[variant];

    const buttonState = isPending
        ? State.FollowPending
        : isFollowing
          ? hovering && isMedium
              ? State.Unfollow
              : State.Following
          : State.Follow;

    return (
        <ToggleFollowButton
            watching={watching}
            profile={profile}
            className={cn(
                'flex h-8 items-center justify-center rounded-lg text-medium font-semibold transition-all',
                // 32px tall to the eye, 44px to a thumb.
                "max-md:relative max-md:after:absolute max-md:after:-inset-y-1.5 max-md:after:inset-x-0 max-md:after:content-['']",
                variantClassName,
                {
                    'bg-main text-primaryBottom hover:opacity-80': buttonState === State.Follow,
                    'border border-current text-lightMain': buttonState === State.Following,
                    'border border-danger border-opacity-50 bg-danger bg-opacity-20 text-danger':
                        buttonState === State.Unfollow,
                    [followButtonClassName]: buttonState === State.Follow,
                    [followingButtonClassName]: buttonState === State.Following,
                    'border border-opacity-50 bg-opacity-20 text-main': buttonState === State.FollowPending,
                },
                className,
            )}
            {...rest}
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
        >
            {buttonLabelRender}
        </ToggleFollowButton>
    );
});
