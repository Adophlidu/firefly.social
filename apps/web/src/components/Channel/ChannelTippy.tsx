import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { type HTMLProps, memo, useState } from 'react';
import { flushSync } from 'react-dom';

import { ChannelCard } from '#/components/Channel/ChannelCard.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelTippyProps extends HTMLProps<HTMLDivElement> {
    channel: Channel;
}

export const ChannelTippy = memo<ChannelTippyProps>(function ChannelTippy({ channel, ...rest }) {
    const isMedium = useIsMedium();
    const [enabled, setEnabled] = useState(false);

    if (!isMedium) return rest.children;

    return (
        <EntityHoverCard
            maxWidth={350}
            onOpen={() => {
                // A warm hover shows on this same turn. Commit the card first so the popper is not empty.
                flushSync(() => setEnabled(true));
            }}
            content={enabled ? <ChannelCard channel={channel} /> : null}
        >
            <div {...rest} />
        </EntityHoverCard>
    );
});
