'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { useState } from 'react';

import { ChannelInfoAction } from '#/components/Channel/ChannelInfoAction.js';
import { DetailHeader } from '#/components/DetailHeader.js';
import { NoSSR } from '#/components/NoSSR.js';
import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface TitleProps {
    channel: Channel;
}

export function Title({ channel }: TitleProps) {
    const [reached, setReached] = useState(false);

    const { scrollY } = useScroll();
    const isMedium = useIsMedium();

    useMotionValueEvent(scrollY, 'change', (value) => {
        if (document.body.style.position === 'fixed') return;
        setReached(value > 48);
    });

    return (
        <DetailHeader
            // Club lives under (detail), so this is the only mobile header (no NavigatorBar).
            className="z-30"
            title={resolveChannelName(channel) || '-'}
            actions={
                <NoSSR>
                    <ChannelInfoAction channel={channel} showFollow={reached || !isMedium} showAskChat ghost />
                </NoSSR>
            }
        />
    );
}
