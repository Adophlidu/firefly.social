'use client';

import EmptyStatusIcon from '@dimensiondev/assets/empty-status.svg';
import { Source } from '@dimensiondev/enums';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { MicrophoneIcon } from '@dimensiondev/icons/MicrophoneIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { SpaceCard, SpaceCardLoading, SpaceCardShell, type SpaceCardTag } from '@dimensiondev/ui/post-links/SpaceCard';
import { isToday } from '@dimensiondev/utils/isToday';
import { isTomorrow } from '@dimensiondev/utils/isTomorrow';
import { resolveValue } from '@dimensiondev/utils/resolveValue';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { ProfileVerifyBadge } from '#/components/ProfileVerifyBadge/index.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { formatTwitterProfile } from '#/providers/twitter/formatTwitterProfile.js';
import { getSpace } from '#/providers/twitter/getSpace.js';

interface Props {
    spaceId: string;
}

function TweetSpaceContent({ spaceId }: Props) {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['twitter-space', spaceId],
        async queryFn() {
            const response = await getSpace(spaceId);
            return response;
        },
    });

    if (isLoading) {
        return <SpaceCardLoading />;
    }

    if (error) {
        return (
            <SpaceCardShell>
                <p className="text-[13px] font-semibold leading-6">
                    <Trans>Something went wrong</Trans>
                </p>
                <ClickableArea
                    className="rounded-full bg-[rgba(24,26,32,0.5)] px-3 py-2 text-sm leading-[18px]"
                    onClick={() => refetch()}
                >
                    <Trans>Try again</Trans>
                </ClickableArea>
            </SpaceCardShell>
        );
    }

    const space = data?.data;

    if (!space) {
        return (
            <SpaceCardShell>
                <EmptyStatusIcon className="h-[64px] w-[80px]" />
                <p className="text-[13px] font-semibold leading-6">
                    <Trans>This space does not exist.</Trans>
                </p>
            </SpaceCardShell>
        );
    }

    const rawCreator = data?.includes?.users?.find((user) => user.id === data.data.creator_id);
    const creator = rawCreator ? formatTwitterProfile(rawCreator) : undefined;

    const tags: SpaceCardTag[] = resolveValue(() => {
        switch (space.state) {
            case 'canceled':
                return [{ label: <Trans>Canceled</Trans> }];
            case 'live':
                return [
                    { icon: <MicrophoneIcon width={16} height={16} />, label: <Trans>Live</Trans> },
                    { label: <Trans>{space.participant_count?.toLocaleString()} listening</Trans> },
                ];
            case 'ended':
                return [
                    {
                        icon: <MicrophoneIcon width={16} height={16} />,
                        label: <Trans>Ended on {dayjs(space.ended_at).format('MMM DD')}</Trans>,
                    },
                    { label: <Trans>{space.participant_count?.toLocaleString()} turned in</Trans> },
                ];
            case 'scheduled':
                if (isToday(space.scheduled_start)) {
                    return [
                        {
                            icon: <CalendarIcon width={16} height={16} />,
                            label: <Trans>Today at {dayjs(space.scheduled_start).format('HH:mm')}</Trans>,
                        },
                    ];
                }
                if (isTomorrow(space.scheduled_start)) {
                    return [
                        {
                            icon: <CalendarIcon width={16} height={16} />,
                            label: <Trans>Tomorrow at {dayjs(space.scheduled_start).format('HH:mm')}</Trans>,
                        },
                    ];
                }
                return [
                    {
                        icon: <CalendarIcon width={16} height={16} />,
                        label: dayjs(space.scheduled_start).format('MMM DD, YYYY [at] HH:mm'),
                    },
                ];
            default:
                safeUnreachable(space.state);
                return [];
        }
    });

    return (
        <SpaceCard
            href={`https://x.com/i/spaces/${space.id}`}
            title={space.title}
            tags={tags}
            host={
                creator
                    ? {
                          name: creator.displayName,
                          avatar: <Avatar className="size-[18px]" src={creator.pfp} size={18} alt={creator.handle} />,
                          badge: <ProfileVerifyBadge className="flex items-center space-x-1" profile={creator} />,
                      }
                    : undefined
            }
            LinkComponent={Link}
        />
    );
}

export const TweetSpace = memo<Props>(function TweetSpace({ spaceId }) {
    return (
        <LoginRequiredGuard
            source={Source.Twitter}
            fallback={
                <SpaceCardShell>
                    <p className="text-[13px] font-semibold leading-6">
                        <Trans>Log in with your X account to view</Trans>
                    </p>
                    <ClickableArea
                        className="rounded-full bg-[rgba(24,26,32,0.5)] px-3 py-2 text-sm leading-[18px]"
                        onClick={() => openLoginModalWithGuard()}
                    >
                        <Trans>Login</Trans>
                    </ClickableArea>
                </SpaceCardShell>
            }
        >
            <TweetSpaceContent spaceId={spaceId} />
        </LoginRequiredGuard>
    );
});
