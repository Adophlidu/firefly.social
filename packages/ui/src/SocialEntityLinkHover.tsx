'use client';

import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';
import { SocialProfileCard } from '@dimensiondev/ui/SocialProfileCard';
import { memo, useContext } from 'react';

import type { FireflyLinkTarget } from '#/fireflyLinkData.js';
import { SocialEntityHoverContext } from '#/SocialEntityHoverContext.js';
import { channelHoverCard, profileHoverCard } from '#/socialEntityHoverIndex.js';

// Opaque surface: the card's own bg-lightBg is translucent in dark mode.
const CARD_CLASS = 'bg-primaryBottom my-0 w-[300px]';

export const SocialEntityLinkHover = memo(function SocialEntityLinkHover({
    target,
    label,
    image,
}: {
    target: Extract<FireflyLinkTarget, { kind: 'profile' | 'club' }>;
    label?: string;
    image?: string;
}) {
    const index = useContext(SocialEntityHoverContext);

    if (target.kind === 'profile') {
        return (
            <SocialProfileCard
                data={profileHoverCard(index, target.source, target.handle, { displayName: label, avatar: image })}
                className={CARD_CLASS}
            />
        );
    }

    return (
        <ChannelClientCard
            data={channelHoverCard(index, target.source, target.id, { name: label, image })}
            className={CARD_CLASS}
        />
    );
});
