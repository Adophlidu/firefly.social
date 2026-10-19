'use client';

import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';
import { SocialProfileCard } from '@dimensiondev/ui/SocialProfileCard';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useContext } from 'react';

import { ENTITY_HOVER_CARD_CLASS } from '#/EntityHoverCard.js';
import type { FireflyLinkTarget } from '#/fireflyLinkData.js';
import { SocialEntityHoverContext } from '#/SocialEntityHoverContext.js';
import { channelHoverCard, profileHoverCard } from '#/socialEntityHoverIndex.js';

const CARD_CLASS = cn(ENTITY_HOVER_CARD_CLASS, 'w-[300px]');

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
