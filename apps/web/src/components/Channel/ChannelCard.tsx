'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { Trans } from '@lingui/react/macro';
import { memo, type MouseEvent, useCallback } from 'react';

import { ChannelFollowerCount } from '#/components/Channel/ChannelFollowerCount.js';
import { ToggleFollowChannelButton } from '#/components/Channel/ToggleFollowChannelButton.js';
import { EntityHoverCardSkeleton } from '#/components/EntityHoverCardSkeleton.js';
import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { getChannelUrl } from '#/helpers/getChannelUrl.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelCardProps {
    channel?: Channel | null;
    loading?: boolean;
}

export const ChannelCard = memo<ChannelCardProps>(function ChannelCard({ channel, loading }) {
    const router = useRouter();

    const handleNavigateToDetail = useCallback(
        (event: MouseEvent<HTMLDivElement>) => {
            event.stopPropagation();
            event.preventDefault();
            if (!channel) return;
            router.push(getChannelUrl(channel));
        },
        [channel, router],
    );

    if (loading) {
        return <EntityHoverCardSkeleton />;
    }

    if (!channel) return;

    const followerCount = channel.followerCount ?? 0;
    const isBsky = channel.source === Source.Bsky;
    const isLens = channel.source === Source.Lens;
    const subtitle =
        isBsky || isLens ? channel.lead?.handle ? <Trans>By @{channel.lead.handle}</Trans> : null : `/${channel.id}`;

    return (
        <div className="flex w-[350px] flex-col gap-3 rounded-2xl bg-primaryBottom p-4 dark:shadow-primaryDark">
            <div className="flex cursor-pointer items-center gap-3" onClick={handleNavigateToDetail}>
                {channel.imageUrl ? (
                    <Avatar src={channel.imageUrl} alt="avatar" size={56} className="size-14 shrink-0 rounded-full" />
                ) : (
                    <SocialSourceIcon className="shrink-0 rounded-full" source={channel.source} size={56} />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-1">
                        <span className="min-w-0 truncate text-base font-bold leading-6 text-lightMain hover:underline">
                            {channel.name}
                        </span>
                        <SocialSourceIcon source={channel.source} className="shrink-0" size={16} />
                    </div>
                    {subtitle ? <span className="truncate text-sm leading-5 text-secondary">{subtitle}</span> : null}
                </div>
            </div>

            {channel.description ? (
                <div className="cursor-pointer" onClick={handleNavigateToDetail}>
                    <BioMarkup
                        className="line-clamp-3 break-words text-sm leading-5 text-lightMain"
                        source={channel.source}
                    >
                        {channel.description}
                    </BioMarkup>
                </div>
            ) : null}

            <div className="text-sm leading-5">
                <ChannelFollowerCount channel={channel} followerCount={followerCount} countClassName="font-bold" />
            </div>

            <ToggleFollowChannelButton needRefetch channel={channel} className="h-9 min-h-9 w-full rounded-lg" />
        </div>
    );
});
