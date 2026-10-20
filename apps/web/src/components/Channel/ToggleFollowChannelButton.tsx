'use client';

import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { ToggleButton } from '@dimensiondev/ui/ToggleButton';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import {
    joinOrRequestLensChannel,
    leaveLensChannelMembership,
    type LensClubJoinOutcome,
} from '#/providers/lens/requestLensChannelMembership.js';
import { resolveChannelMembershipStatus } from '#/providers/lens/resolveChannelMembershipStatus.js';
import { captureFollowChannelEvent, captureUnfollowChannelEvent } from '#/providers/telemetry/captureChannelEvent.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface ToggleFollowChannelButtonProps extends ClickableButtonProps {
    channel: Channel;
    needRefetch?: boolean;
}

function JoinLabel({ source, joined }: { source: Source; joined: boolean }) {
    if (source === Source.Bsky) return joined ? <Trans>Added</Trans> : <Trans>Add</Trans>;
    if (source === Source.Lens) return joined ? <Trans>Joined</Trans> : <Trans>Join</Trans>;
    return joined ? <Trans>Following</Trans> : <Trans>Follow</Trans>;
}

function LeaveLabel({ source }: { source: Source }) {
    if (source === Source.Bsky) return <Trans>Remove</Trans>;
    if (source === Source.Lens) return <Trans>Leave</Trans>;
    return <Trans>Unfollow</Trans>;
}

function getFollowSuccessMessage(channel: Channel, isFollowing: boolean) {
    const sourceName = resolveSourceName(channel.source);

    switch (channel.source) {
        case Source.Bsky:
            return isFollowing ? (
                <Trans>
                    Removed {`#${channel.name}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Added {`#${channel.name}`} on {sourceName}
                </Trans>
            );
        case Source.Lens:
            return isFollowing ? (
                <Trans>
                    Left {`#${channel.name}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Joined {`#${channel.name}`} on {sourceName}
                </Trans>
            );
        case Source.Farcaster:
        case Source.Twitter:
            return isFollowing ? (
                <Trans>
                    Unfollowed {`/${channel.id}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Followed {`/${channel.id}`} on {sourceName}
                </Trans>
            );
        default:
            safeUnreachable(channel.source);
            return isFollowing ? (
                <Trans>
                    Unfollowed {`/${channel.id}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Followed {`/${channel.id}`} on {sourceName}
                </Trans>
            );
    }
}

function getFollowErrorMessage(channel: Channel, isFollowing: boolean) {
    const sourceName = resolveSourceName(channel.source);

    switch (channel.source) {
        case Source.Bsky:
            return isFollowing ? (
                <Trans>
                    Failed to remove {`#${channel.name}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Failed to add {`#${channel.name}`} on {sourceName}
                </Trans>
            );
        case Source.Lens:
            return isFollowing ? (
                <Trans>
                    Failed to leave {`#${channel.name}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Failed to join {`#${channel.name}`} on {sourceName}
                </Trans>
            );
        case Source.Farcaster:
        case Source.Twitter:
            return isFollowing ? (
                <Trans>
                    Failed to unfollow {`/${channel.id}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Failed to follow {`/${channel.id}`} on {sourceName}
                </Trans>
            );
        default:
            safeUnreachable(channel.source);
            return isFollowing ? (
                <Trans>
                    Failed to unfollow {`/${channel.id}`} on {sourceName}
                </Trans>
            ) : (
                <Trans>
                    Failed to follow {`/${channel.id}`} on {sourceName}
                </Trans>
            );
    }
}

export const ToggleFollowChannelButton = memo<ToggleFollowChannelButtonProps>(function ToggleFollowChannelButton({
    channel: defaultChannel,
    needRefetch,
    ...rest
}) {
    const profile = useCurrentProfile(defaultChannel.source);

    const enabled = [Source.Farcaster, Source.Bsky, Source.Lens].includes(defaultChannel.source);

    const { data: channel = defaultChannel, isLoading } = useQuery({
        queryKey: ['channel', defaultChannel.source, defaultChannel.id, profile?.profileId],
        enabled: needRefetch && !!profile?.profileId,
        staleTime: STALE_TIMES.MINUTE_5,

        queryFn: async () => {
            const channel = await resolveSocialMediaProvider(defaultChannel.source).getChannelById(
                defaultChannel?.id,
                true,
                defaultChannel.ownerId,
                profile?.profileId,
            );
            return channel;
        },
    });

    const isFollowing = !!channel.isMember;
    const isLens = channel.source === Source.Lens;
    const membershipStatus = isLens ? resolveChannelMembershipStatus(channel) : undefined;

    const [{ loading }, toggleFollow] = useAsyncFn(async () => {
        if (!profile?.profileId) {
            openLoginModalWithGuard({ source: channel.source });
            return;
        }

        try {
            const provider = resolveSocialMediaProvider(channel.source);
            let lensJoinResult: LensClubJoinOutcome | undefined;
            let otherResult: boolean;
            if (isLens) {
                if (isFollowing) {
                    otherResult = await leaveLensChannelMembership(channel, profile.profileId);
                } else {
                    lensJoinResult = await joinOrRequestLensChannel(channel, profile.profileId);
                    otherResult = true;
                }
            } else {
                otherResult = isFollowing ? await provider.leaveChannel(channel) : await provider.joinChannel(channel);
            }
            if (lensJoinResult === 'pending') return;
            if (!otherResult) throw new Error('Failed to toggle follow channel');

            enqueueSuccessMessage(getFollowSuccessMessage(channel, isFollowing));
            if (isFollowing) {
                captureUnfollowChannelEvent(channel);
            } else {
                captureFollowChannelEvent(channel);
            }
        } catch (error) {
            enqueueErrorMessage(getFollowErrorMessage(channel, isFollowing), {
                error,
            });
            throw error;
        }
    }, [channel, isFollowing, isLens, profile?.profileId]);

    if (!enabled || (!isLoading && isLens && membershipStatus === 'notEligible')) return null;

    const pending = membershipStatus === 'pendingRequest';

    return (
        <ToggleButton
            {...rest}
            loading={loading || isLoading}
            active={!!channel.isMember}
            disabled={pending || rest.disabled}
            hoverLabel={<LeaveLabel source={channel.source} />}
            onClick={toggleFollow}
        >
            {pending ? <Trans>Pending</Trans> : <JoinLabel source={channel.source} joined={!!channel.isMember} />}
        </ToggleButton>
    );
});
