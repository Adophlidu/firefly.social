import { AsyncStatus, Source } from '@dimensiondev/enums';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { memo, type ReactNode, useEffect, useMemo } from 'react';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { consumePendingFollow, savePendingFollow } from '#/helpers/pendingFollow.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useToggleFollow } from '#/hooks/useToggleFollow.js';
import { useWatchProfileFollowStatus } from '#/hooks/useWatchProfileFollowStatus.js';
import { capturePendingFollowCompleteEvent } from '#/providers/telemetry/capturePendingFollowEvent.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

interface ToggleFollowButtonProps extends Omit<ClickableButtonProps, 'children'> {
    profile: Profile;
    watching?: boolean;
    children: (isSuperFollow: boolean, loading: boolean) => ReactNode;
}

export const ToggleFollowButton = memo(function ToggleFollowButton({
    profile,
    watching,
    onClick,
    children,
    ...rest
}: ToggleFollowButtonProps) {
    const isLogin = useIsLogin(profile.source);
    const following = useWatchProfileFollowStatus(profile, watching);
    const [loading, toggleFollow] = useToggleFollow({
        ...profile,
        viewerContext: {
            ...profile.viewerContext,
            following,
        },
    });

    // Complete a Follow clicked while signed out, once the visitor is signed in to this source.
    useEffect(() => {
        if (!isLogin || following || !profile.profileId) return;
        if (!consumePendingFollow(profile.source, profile.profileId)) return;
        toggleFollow.mutate(undefined, {
            onSuccess: () => capturePendingFollowCompleteEvent(profile.source),
        });
    }, [isLogin, following, profile.source, profile.profileId, toggleFollow]);

    const isMyTwitterProfilePending = useTwitterProfileStore((state) => state.status === AsyncStatus.Pending);

    const showSuperFollow = false;
    const showLoading = loading || (profile.source === Source.Twitter && isMyTwitterProfilePending);
    const buttonLabel = useMemo(() => children(showSuperFollow, showLoading), [children, showSuperFollow, showLoading]);

    return (
        <ClickableButton
            enableDefault
            enablePropagate
            {...rest}
            disabled={showLoading || rest.disabled}
            onClick={(event) => {
                onClick?.(event);
                if (following && profile.canUnfollow === false) {
                    enqueueWarningMessage('You cannot unfollow this user');
                    return;
                }
                if (!following && profile.canFollow === false) {
                    enqueueWarningMessage('You cannot follow this user');
                    return;
                }
                if (!isLogin) {
                    if (!following && profile.profileId) savePendingFollow(profile.source, profile.profileId);
                    openLoginModalWithGuard({ source: profile.source });
                    return;
                }
                toggleFollow.mutate();
            }}
        >
            {buttonLabel}
        </ClickableButton>
    );
});
