'use client';

import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { SocialProfileCard } from '@dimensiondev/ui/SocialProfileCard';
import { memo, type ReactNode } from 'react';

// Tippy clones `children` to attach a ref, so the trigger has to originate in a
// client component rather than directly in the (server) overlays page.
const PROFILE = {
    source: 'lens' as const,
    handle: 'stani',
    displayName: 'Stani',
    avatar: 'https://cdn.stamp.fyi/avatar/stani.eth',
    bio: 'Founder of Lens and Aave. Building the social layer of the open web.',
    followerCount: 145_000,
    followingCount: 890,
};

const CHANNEL = {
    source: 'farcaster' as const,
    id: 'base',
    name: 'Base',
    image: 'https://picsum.photos/seed/firefly-channel/96/96',
    description: 'Everything onchain, built on Base.',
    followerCount: 98_400,
};

const HoverName = memo(function HoverName({ children, card }: { children: string; card: ReactNode }) {
    return (
        <EntityHoverCard content={card}>
            <span className="cursor-pointer font-bold text-highlight">{children}</span>
        </EntityHoverCard>
    );
});

export const ProfileHoverDemo = memo(function ProfileHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover <HoverName card={<SocialProfileCard data={PROFILE} className="my-0 w-[300px]" />}>Stani</HoverName>.
        </p>
    );
});

export const ChannelHoverDemo = memo(function ChannelHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Hover <HoverName card={<ChannelClientCard data={CHANNEL} className="my-0 w-[300px]" />}>Base</HoverName>.
        </p>
    );
});
