'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { useState } from 'react';

import { ChannelInfoAction } from '#/components/Channel/ChannelInfoAction.js';
import { NoSSR } from '#/components/NoSSR.js';
import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import { useComeBack } from '#/hooks/useComeback.js';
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

    const comeback = useComeBack();

    return (
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-line bg-primaryBottom pl-4 pr-3">
            <h1 className="flex min-w-0 items-center gap-7">
                <ArrowLeftIcon
                    width={24}
                    height={24}
                    className="shrink-0 cursor-pointer text-lightMain"
                    onClick={comeback}
                />
                <span className="min-w-0 truncate text-xl font-black text-lightMain">
                    {resolveChannelName(channel) || '-'}
                </span>
            </h1>

            <NoSSR>
                {(channel && reached) || !isMedium ? <ChannelInfoAction channel={channel} showAskChat /> : null}
            </NoSSR>
        </header>
    );
}
