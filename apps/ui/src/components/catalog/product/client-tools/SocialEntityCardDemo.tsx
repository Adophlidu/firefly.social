'use client';

import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';
import { SocialPostCard, type SocialPostCardData } from '@dimensiondev/ui/SocialPostCard';
import { SocialProfileCard, type SocialProfileCardData } from '@dimensiondev/ui/SocialProfileCard';
import { composeUserMessageText } from '@dimensiondev/ui/userClientTools';
import { UserMessage } from '@dimensiondev/ui/UserMessage';
import { memo } from 'react';

const POST: SocialPostCardData = {
    source: 'farcaster',
    id: '0x6a1b2c3d',
    author: {
        displayName: 'Vitalik Buterin',
        handle: 'vitalik.eth',
        avatar: 'https://cdn.stamp.fyi/avatar/vitalik.eth',
    },
    text: 'Rollups are the scaling path. The next step is making them cheaper to verify and easier to exit — here is what that looks like in practice.',
    media: [{ url: 'https://picsum.photos/seed/firefly-post/320/320', kind: 'image' }],
    createdAt: Date.parse('2026-09-01T00:00:00Z'),
    stats: { replies: 128, reposts: 342, likes: 2_450 },
};

const PROFILE: SocialProfileCardData = {
    source: 'lens',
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

export const SocialPostCardDemo = memo(function SocialPostCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <SocialPostCard data={POST} />
        </div>
    );
});

export const SocialPostCardTextOnlyDemo = memo(function SocialPostCardTextOnlyDemo() {
    return (
        <div className="w-full max-w-lg">
            <SocialPostCard data={{ ...POST, source: 'twitter', media: [], stats: undefined }} />
        </div>
    );
});

export const SocialProfileCardDemo = memo(function SocialProfileCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <SocialProfileCard data={PROFILE} />
        </div>
    );
});

export const ChannelClientCardDemo = memo(function ChannelClientCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <ChannelClientCard data={CHANNEL} />
        </div>
    );
});

export const UserMessageWithCardDemo = memo(function UserMessageWithCardDemo() {
    const text = composeUserMessageText({ name: '@firefly/social-post', payload: { ...POST } }, 'Summarize this post');
    return (
        <div className="w-full max-w-2xl">
            <UserMessage message={{ id: 'demo', parts: [{ type: 'text', text }] }} />
        </div>
    );
});
