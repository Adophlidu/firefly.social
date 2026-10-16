'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { memo, type MouseEvent, useCallback } from 'react';

import { ToggleFollowChannelButton } from '#/components/Channel/ToggleFollowChannelButton.js';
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
        return (
            <div className="w-[350px] rounded-2xl border border-secondaryLine bg-primaryBottom p-4">
                <div className="animate-pulse">
                    <div className="flex w-full gap-2.5">
                        <div className="size-20 rounded-full bg-third" />
                        <div className="flex flex-1 flex-col justify-between">
                            <div className="h-3 w-[120px] rounded bg-third" />
                            <div className="h-3 w-[120px] rounded bg-third" />
                            <div className="h-3 w-[120px] rounded bg-third" />
                        </div>
                    </div>
                    <div className="mt-3 space-y-4">
                        <div className="h-3 w-full rounded bg-third" />
                        <div className="h-3 w-full rounded bg-third" />
                    </div>
                </div>
            </div>
        );
    }

    if (!channel) return;

    const followerCount = channel.followerCount ?? 0;
    const isBsky = channel.source === Source.Bsky;
    const isLens = channel.source === Source.Lens;

    return (
        <div className="w-[350px] rounded-2xl border border-secondaryLine bg-primaryBottom p-4">
            <div className="flex gap-2.5">
                {channel.imageUrl ? (
                    <Avatar
                        src={channel.imageUrl}
                        alt="avatar"
                        size={50}
                        onClick={handleNavigateToDetail}
                        className="size-[50px] cursor-pointer rounded-full"
                    />
                ) : (
                    <SocialSourceIcon className="rounded-full" source={channel.source} size={50} />
                )}

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-center gap-[6px] whitespace-nowrap">
                        <span
                            onClick={handleNavigateToDetail}
                            className="cursor-pointer overflow-auto truncate text-lg font-bold text-lightMain hover:underline"
                        >
                            {channel.name}
                        </span>
                        <SocialSourceIcon source={channel.source} className="shrink-0" size={18} />
                    </div>
                    <div
                        onClick={handleNavigateToDetail}
                        className="flex cursor-pointer items-center gap-2 text-medium text-secondary"
                    >
                        {isBsky || isLens ? (
                            channel.lead?.handle ? (
                                <span className="min-w-0 truncate whitespace-nowrap">
                                    <Trans>By @{channel.lead?.handle || '-'}</Trans>
                                </span>
                            ) : null
                        ) : (
                            <span className="min-w-0 truncate whitespace-nowrap">/{channel.id}</span>
                        )}
                        <div className="flex items-center gap-2">
                            {!isBsky ? (
                                <UserIcon width={18} height={18} />
                            ) : (
                                <HeartIcon width={16} height={16} variant="filled" className="text-secondary" />
                            )}
                            <data value={followerCount} className="text-medium leading-6 text-lightMain">
                                {nFormatter(followerCount)}
                            </data>
                        </div>
                    </div>
                </div>
            </div>

            <div onClick={handleNavigateToDetail}>
                <BioMarkup
                    className="mt-3 line-clamp-2 text-medium leading-[22px] text-lightMain"
                    source={channel.source}
                >
                    {channel.description ?? '-'}
                </BioMarkup>
            </div>

            <ToggleFollowChannelButton needRefetch channel={channel} className="mt-3 w-full rounded-lg" />
        </div>
    );
});
