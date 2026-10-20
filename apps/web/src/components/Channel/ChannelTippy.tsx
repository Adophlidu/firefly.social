import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { useQuery } from '@tanstack/react-query';
import { type HTMLProps, memo, useState } from 'react';
import { flushSync } from 'react-dom';

import { ChannelCard } from '#/components/Channel/ChannelCard.js';
import { STALE_TIMES } from '#/constants/query.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelTippyProps extends HTMLProps<HTMLDivElement> {
    channel: Channel;
}

export const ChannelTippy = memo<ChannelTippyProps>(function ChannelTippy({ channel, ...rest }) {
    const isMedium = useIsMedium();
    const [enabled, setEnabled] = useState(false);

    // List items (e.g. Trending Clubs) carry no counts or lead, so load the full channel on hover.
    const { data } = useQuery<Channel | null>({
        enabled,
        queryKey: ['channel', channel.source, channel.id],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: async () => (await resolveSocialMediaProvider(channel.source).getChannelById(channel.id)) ?? null,
    });

    if (!isMedium) return rest.children;

    return (
        <EntityHoverCard
            maxWidth={350}
            onOpen={() => {
                // A warm hover shows on this same turn. Commit the card first so the popper is not empty.
                flushSync(() => setEnabled(true));
            }}
            content={enabled ? <ChannelCard channel={data ?? channel} /> : null}
        >
            <div {...rest} />
        </EntityHoverCard>
    );
});
