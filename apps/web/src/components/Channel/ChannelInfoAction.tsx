'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useQuery } from '@tanstack/react-query';

import { AskChatButton } from '#/components/AskChatButton.js';
import { ChannelMoreAction } from '#/components/Channel/ChannelMoreAction.js';
import { ToggleFollowChannelButton } from '#/components/Channel/ToggleFollowChannelButton.js';
import { DETAIL_HEADER_GHOST_ACTION_CLASS_NAME } from '#/components/DetailHeader.js';
import { STALE_TIMES } from '#/constants/query.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { channelToChatClientTool } from '#/helpers/toChatClientTool.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelInfoActionProps extends React.HTMLAttributes<HTMLDivElement> {
    channel: Channel;
    needRefetch?: boolean;
    /** Show the "Ask Firefly AI" entry (the channel page only). */
    showAskChat?: boolean;
    showFollow?: boolean;
    showMore?: boolean;
    /** Ghost icon buttons, as in the profile title bar. */
    ghost?: boolean;
}

export function ChannelInfoAction({
    channel: defaultChannel,
    className,
    needRefetch = true,
    showAskChat = false,
    showFollow = true,
    showMore = true,
    ghost = false,
}: ChannelInfoActionProps) {
    const profile = useCurrentProfile(defaultChannel.source);
    const { data, isLoading } = useQuery({
        queryKey: ['channel', defaultChannel.source, defaultChannel.id, profile?.profileId],
        enabled: !!profile && needRefetch,
        staleTime: STALE_TIMES.MINUTE_5,

        queryFn: async () => {
            const channel = await resolveSocialMediaProvider(defaultChannel.source).getChannelById(
                defaultChannel.id,
                true,
                undefined,
                profile?.profileId,
            );
            return channel;
        },
    });

    return (
        <div className={cn('flex items-center', ghost ? 'gap-1' : 'gap-2', className)}>
            {showFollow ? (
                <ToggleFollowChannelButton
                    className={ghost ? 'mr-1' : undefined}
                    needRefetch={!needRefetch}
                    loading={isLoading}
                    channel={data || defaultChannel}
                />
            ) : null}
            {showAskChat ? (
                <AskChatButton
                    kind="channel"
                    // `showAskChat` is set only by the channel page header.
                    pageContext
                    getTool={() => channelToChatClientTool(data || defaultChannel)}
                    buttonClassName={
                        ghost ? DETAIL_HEADER_GHOST_ACTION_CLASS_NAME : 'border border-lightLineSecond text-lightMain'
                    }
                />
            ) : null}
            {showMore ? (
                <ChannelMoreAction
                    channel={data || defaultChannel}
                    buttonClassName={ghost ? DETAIL_HEADER_GHOST_ACTION_CLASS_NAME : undefined}
                />
            ) : null}
        </div>
    );
}
