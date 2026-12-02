'use client';

import { PostDraftCard, type PostDraftCardData } from '@dimensiondev/ui/PostDraftCard';
import { memo } from 'react';

const DRAFT: PostDraftCardData = {
    text: 'gm Firefly 🔥\n\nShipping a new way to write posts with AI today.',
    platform: 'twitter',
    title: 'Version 1',
};

const OVER_LIMIT: PostDraftCardData = {
    text: 'Firefly brings your Farcaster, Lens, X and Bluesky feeds into one place, so you can read, reply and post everywhere without switching apps. Today we are shipping a new way to write posts with AI: ask for a draft, tweak it in the composer, and publish to every network at once.',
    platform: 'twitter',
};

export const PostDraftCardDemo = memo(function PostDraftCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <PostDraftCard data={DRAFT} />
        </div>
    );
});

export const PostDraftCardComposerDemo = memo(function PostDraftCardComposerDemo() {
    return (
        <div className="w-full max-w-lg">
            <PostDraftCard data={DRAFT} onOpenComposer={() => {}} />
        </div>
    );
});

export const PostDraftCardOverLimitDemo = memo(function PostDraftCardOverLimitDemo() {
    return (
        <div className="w-full max-w-lg">
            <PostDraftCard data={OVER_LIMIT} onOpenComposer={() => {}} />
        </div>
    );
});
